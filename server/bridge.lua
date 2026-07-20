-- Framework bridge. Everything framework-specific lives here so the rest of
-- the resource works with one neutral job shape:
--   job = {
--     name        = 'trucker',           -- identifier, [a-z0-9_]
--     label       = 'Trucker',
--     type        = 'sales' | nil,       -- qb/qbx job type (optional)
--     defaultDuty = true,                -- qb/qbx only
--     offDutyPay  = false,               -- qb/qbx only
--     grades      = {                    -- ARRAY, index 1 = grade 0
--       { name = 'Driver', payment = 50,  isboss = false, bankAuth = false },
--       { name = 'Boss',   payment = 100, isboss = true,  bankAuth = true  },
--     },
--   }
-- Each framework gets the exact grade shape it expects:
--   qbx : grades keyed [0..n]   with name/payment + isboss/bankAuth
--   qb  : grades keyed ['0'..]  with name/payment + isboss/bankAuth
--   esx : job_grades DB rows; a boss grade is stored with grade name 'boss'
--         (the esx_society convention), salary = payment.
Bridge = {}

local framework = Config.Framework
if framework == 'auto' then
    if GetResourceState('qbx_core') == 'started' then framework = 'qbx'
    elseif GetResourceState('qb-core') == 'started' then framework = 'qb'
    elseif GetResourceState('es_extended') == 'started' then framework = 'esx'
    else
        print('^1[nexdev_jobcreator] No supported framework found (qbx_core / qb-core / es_extended)^0')
        framework = 'none'
    end
end
Bridge.Framework = framework

local ESX, QBCore
if framework == 'esx' then
    ESX = exports.es_extended:getSharedObject()
elseif framework == 'qb' then
    QBCore = exports['qb-core']:GetCoreObject()
end

local function getPlayer(src)
    if framework == 'esx' then return ESX.GetPlayerFromId(src) end
    if framework == 'qb' then return QBCore.Functions.GetPlayer(src) end
    if framework == 'qbx' then return exports.qbx_core:GetPlayer(src) end
    return nil
end
Bridge.GetPlayer = getPlayer

function Bridge.GetIdentifier(src)
    local p = getPlayer(src)
    if not p then return nil end
    if framework == 'esx' then return p.identifier end
    return p.PlayerData.citizenid
end

--- Character (roleplay) name, falling back to the account name.
function Bridge.GetCharName(src)
    local p = getPlayer(src)
    if p then
        if framework == 'esx' then
            local ok, name = pcall(function() return p.getName() end)
            if ok and type(name) == 'string' and #name > 0 then return name end
        else
            local ci = p.PlayerData.charinfo
            if ci and ci.firstname then
                return (('%s %s'):format(ci.firstname, ci.lastname or '')):match('^%s*(.-)%s*$')
            end
        end
    end
    return GetPlayerName(src) or 'Unknown'
end

--- Framework group / ace based admin check. SERVER SIDE ONLY source of truth.
function Bridge.IsAdmin(src)
    if IsPlayerAceAllowed(src, Config.AdminPermission.Ace) then return true end
    local p = getPlayer(src)
    if not p then return false end
    local group
    if framework == 'esx' then
        group = p.getGroup()
    else
        group = QBCore and QBCore.Functions.GetPermission(src) or nil
        if framework == 'qbx' then
            for _, g in ipairs(Config.AdminPermission.Groups) do
                if IsPlayerAceAllowed(src, ('group.%s'):format(g)) then return true end
            end
        end
    end
    if group then
        for _, g in ipairs(Config.AdminPermission.Groups) do
            if group == g then return true end
        end
    end
    return false
end

function Bridge.Notify(src, message, ntype)
    TriggerClientEvent('nexdev_jobcreator:client:notify', src, message, ntype or 'info')
end

-- ── Database (ESX only, via oxmysql) ────────────────────────────────────────
local function dbReady()
    return GetResourceState('oxmysql') == 'started'
end

--- Awaitable oxmysql call without a hard manifest dependency.
local function sql(query, params)
    local p = promise.new()
    exports.oxmysql:execute(query, params or {}, function(result)
        p:resolve(result or false)
    end)
    return Citizen.Await(p)
end

-- ── Job queries ─────────────────────────────────────────────────────────────
--- Does the job already exist in the framework (any source)?
function Bridge.JobExists(name)
    if framework == 'qb' then
        return QBCore.Shared.Jobs[name] ~= nil
    elseif framework == 'qbx' then
        local ok, jobs = pcall(function() return exports.qbx_core:GetJobs() end)
        return ok and jobs and jobs[name] ~= nil or false
    elseif framework == 'esx' then
        local ok, exists = pcall(function() return ESX.DoesJobExist(name, 0) end)
        return ok and exists or false
    end
    return false
end

function Bridge.GetJobName(src)
    local p = getPlayer(src)
    if not p then return nil end
    if framework == 'esx' then
        local job = p.getJob()
        return job and job.name or nil
    end
    local job = p.PlayerData.job
    return job and job.name or nil
end

function Bridge.GetJobGrade(src)
    local p = getPlayer(src)
    if not p then return 0 end
    if framework == 'esx' then
        local job = p.getJob()
        return job and job.grade or 0
    end
    local job = p.PlayerData.job
    return job and job.grade and (job.grade.level or 0) or 0
end

function Bridge.SetJob(src, name, grade)
    local p = getPlayer(src)
    if not p then return false end
    local ok = pcall(function()
        if framework == 'esx' then
            p.setJob(name, grade)
        else
            p.Functions.SetJob(name, grade)
        end
    end)
    return ok
end

-- ── Grade conversion ────────────────────────────────────────────────────────
local function qbGrades(job, numericKeys)
    local grades = {}
    for i, g in ipairs(job.grades) do
        local key = numericKeys and (i - 1) or tostring(i - 1)
        grades[key] = {
            name = g.name,
            payment = g.payment,
            isboss = g.isboss or nil,
            bankAuth = g.bankAuth or nil,
        }
    end
    return grades
end

local function qbJobShape(job, numericKeys)
    return {
        label = job.label,
        type = job.type,
        defaultDuty = job.defaultDuty == true,
        offDutyPay = job.offDutyPay == true,
        grades = qbGrades(job, numericKeys),
    }
end

--- ESX grade identifier: 'boss' for boss grades (esx_society convention),
--- otherwise a slug of the grade name, de-duplicated with the grade index.
local function esxGradeIdent(g, index, used)
    local ident = g.isboss and 'boss' or (Util.SanitizeIdent(g.name, 40) or ('grade%d'):format(index))
    if used[ident] then ident = ('%s%d'):format(ident, index) end
    used[ident] = true
    return ident
end

function Bridge.HasBossGrade(job)
    for _, g in ipairs(job.grades) do
        if g.isboss then return true end
    end
    return false
end

-- ── Apply / remove jobs per framework ───────────────────────────────────────
local function applyEsxSociety(job)
    if not Config.ESX.CreateSociety then return end
    if not Bridge.HasBossGrade(job) then return end
    local society = 'society_' .. job.name
    sql("INSERT IGNORE INTO addon_account (name, label, shared) VALUES (?, ?, 1)", { society, job.label })
    sql("INSERT IGNORE INTO datastore (name, label, shared) VALUES (?, ?, 1)", { society, job.label })
    sql("INSERT IGNORE INTO addon_inventory (name, label, shared) VALUES (?, ?, 1)", { society, job.label })
    if GetResourceState('esx_society') == 'started' then
        pcall(function()
            TriggerEvent('esx_society:registerSociety', job.name, job.label, society, society, society, { type = 'public' })
        end)
    end
end

local function applyEsx(job)
    if not dbReady() then return false, 'oxmysql is required for ESX job creation' end
    local ok, err = pcall(function()
        sql("INSERT INTO jobs (name, label) VALUES (?, ?) ON DUPLICATE KEY UPDATE label = VALUES(label)",
            { job.name, job.label })
        sql("DELETE FROM job_grades WHERE job_name = ?", { job.name })
        local used = {}
        for i, g in ipairs(job.grades) do
            sql("INSERT INTO job_grades (job_name, grade, name, label, salary, skin_male, skin_female) VALUES (?, ?, ?, ?, ?, '{}', '{}')",
                { job.name, i - 1, esxGradeIdent(g, i - 1, used), g.name, g.payment })
        end
        applyEsxSociety(job)
    end)
    if not ok then return false, ('database error: %s'):format(err) end
    local refreshed = pcall(function() ESX.RefreshJobs() end)
    if not refreshed then return false, 'ESX.RefreshJobs failed — update es_extended' end
    return true
end

--- Creates or updates the job inside the running framework.
---@return boolean ok, string? error
function Bridge.ApplyJob(job)
    if framework == 'qb' then
        local exists = QBCore.Shared.Jobs[job.name] ~= nil
        local ok, res, msg = pcall(function()
            if exists then
                return exports['qb-core']:UpdateJob(job.name, qbJobShape(job, false))
            end
            return exports['qb-core']:AddJob(job.name, qbJobShape(job, false))
        end)
        if not ok then return false, ('qb-core error: %s'):format(res) end
        if res == false then return false, msg or 'qb-core rejected the job' end
        return true
    elseif framework == 'qbx' then
        local ok, err = pcall(function()
            exports.qbx_core:CreateJobs({ [job.name] = qbJobShape(job, true) })
        end)
        if not ok then return false, ('qbx_core error: %s'):format(err) end
        return true
    elseif framework == 'esx' then
        return applyEsx(job)
    end
    return false, 'no supported framework running'
end

--- Moves every online player holding `name` to the unemployed job, and clamps
--- players whose grade no longer exists after an update.
function Bridge.ReassignPlayers(name, maxGrade)
    for _, sid in ipairs(GetPlayers()) do
        local src = tonumber(sid)
        if src and Bridge.GetJobName(src) == name then
            if maxGrade == nil then
                Bridge.SetJob(src, Config.UnemployedJob, 0)
            elseif Bridge.GetJobGrade(src) > maxGrade then
                Bridge.SetJob(src, name, maxGrade)
            end
        end
    end
end

--- Removes the job from the running framework. Players are reassigned first.
---@return boolean ok, string? error
function Bridge.RemoveJob(name)
    Bridge.ReassignPlayers(name, nil)
    if framework == 'qb' then
        local ok, res, msg = pcall(function() return exports['qb-core']:RemoveJob(name) end)
        if not ok then return false, ('qb-core error: %s'):format(res) end
        if res == false then return false, msg or 'qb-core rejected the removal' end
        return true
    elseif framework == 'qbx' then
        local ok, err = pcall(function() return exports.qbx_core:RemoveJob(name) end)
        if not ok then return false, ('qbx_core error: %s'):format(err) end
        return true
    elseif framework == 'esx' then
        if not dbReady() then return false, 'oxmysql is required for ESX job removal' end
        local society = 'society_' .. name
        local ok, err = pcall(function()
            -- offline players too
            sql("UPDATE users SET job = ?, job_grade = 0 WHERE job = ?", { Config.UnemployedJob, name })
            sql("DELETE FROM job_grades WHERE job_name = ?", { name })
            sql("DELETE FROM jobs WHERE name = ?", { name })
            if Config.ESX.CreateSociety then
                sql("DELETE FROM addon_account_data WHERE account_name = ?", { society })
                sql("DELETE FROM addon_account WHERE name = ?", { society })
                sql("DELETE FROM datastore_data WHERE name = ?", { society })
                sql("DELETE FROM datastore WHERE name = ?", { society })
                sql("DELETE FROM addon_inventory_items WHERE inventory_name = ?", { society })
                sql("DELETE FROM addon_inventory WHERE name = ?", { society })
            end
        end)
        if not ok then return false, ('database error: %s'):format(err) end
        pcall(function() ESX.RefreshJobs() end)
        return true
    end
    return false, 'no supported framework running'
end
