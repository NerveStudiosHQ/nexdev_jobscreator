-- Job store + admin API. Jobs are persisted in data/jobs.json in a neutral
-- shape and (re)applied to the running framework on start, so qb/qbx jobs
-- survive restarts and ESX societies get re-registered every boot.
--
-- SECURITY MODEL
--   · Every mutating callback re-checks Bridge.IsAdmin(src) server side.
--   · Every field of the payload is sanitized/clamped here — the UI's own
--     validation is cosmetic only.
--   · Protected job names can never be created, overwritten or deleted.
--   · Jobs that exist in the framework but were NOT created by this resource
--     are refused unless Config.AllowOverwrite is on.
--   · All writes are rate limited and audit-logged (Discord webhook convar).

local DATA_FILE = 'data/jobs.json'
local jobs = {} -- [name] = neutral job record (see server/bridge.lua header)

local protected = {}
for _, name in ipairs(Config.ProtectedJobs) do protected[name:lower()] = true end

-- ── Persistence ─────────────────────────────────────────────────────────────
local function save()
    SaveResourceFile(GetCurrentResourceName(), DATA_FILE, json.encode({ version = 1, jobs = jobs }), -1)
end

local function jobCount()
    local n = 0
    for _ in pairs(jobs) do n = n + 1 end
    return n
end

local function jobList()
    local out = {}
    for _, job in pairs(jobs) do out[#out + 1] = job end
    table.sort(out, function(a, b) return a.name < b.name end)
    return out
end

-- ── Audit log ───────────────────────────────────────────────────────────────
local function audit(src, action, job)
    local admin = ('%s (%s)'):format(Bridge.GetCharName(src), Bridge.GetIdentifier(src) or ('src:%s'):format(src))
    print(('^2[nexdev_jobcreator]^0 %s %s job "%s"'):format(admin, action, job))

    local webhook = GetConvar('nexdev_jobcreator:webhook', '')
    if webhook == '' then return end
    PerformHttpRequest(webhook, function() end, 'POST', json.encode({
        username = 'Job Creator',
        embeds = { {
            title = ('Job %s'):format(action),
            color = action == 'deleted' and 15548997 or 5763719,
            fields = {
                { name = 'Job', value = job, inline = true },
                { name = 'Admin', value = admin, inline = true },
                { name = 'Framework', value = Bridge.Framework, inline = true },
            },
            timestamp = os.date('!%Y-%m-%dT%H:%M:%SZ'),
        } },
    }), { ['Content-Type'] = 'application/json' })
end

-- ── Validation ──────────────────────────────────────────────────────────────
--- Rebuilds a trusted job record from an untrusted payload.
---@return table? job, string? error
local function sanitizeJob(raw)
    if type(raw) ~= 'table' then return nil, 'invalid payload' end

    local name = Util.SanitizeJobName(raw.name)
    if not name then return nil, ('job name must be %d-%d chars, a-z 0-9 _'):format(Config.Limits.NameMin, Config.Limits.NameMax) end
    if protected[name] then return nil, ('"%s" is a protected job'):format(name) end

    local label = Util.SanitizeLabel(raw.label)
    if not label then return nil, 'job label is required' end

    if type(raw.grades) ~= 'table' or #raw.grades == 0 then return nil, 'at least one grade is required' end
    if #raw.grades > Config.Limits.MaxGrades then return nil, ('max %d grades'):format(Config.Limits.MaxGrades) end

    local grades = {}
    for i, g in ipairs(raw.grades) do
        if type(g) ~= 'table' then return nil, 'invalid grade' end
        local gname = Util.SanitizeLabel(g.name)
        if not gname then return nil, ('grade %d needs a name'):format(i - 1) end
        grades[i] = {
            name = gname,
            payment = math.floor(Util.Clamp(g.payment, 0, Config.Limits.MaxPayment)),
            isboss = g.isboss == true,
            bankAuth = g.bankAuth == true,
        }
    end

    return {
        name = name,
        label = label,
        type = Util.SanitizeIdent(raw.type, 20), -- optional, nil when empty
        defaultDuty = raw.defaultDuty == true,
        offDutyPay = raw.offDutyPay == true,
        grades = grades,
    }
end

-- ── Callbacks (all admin-gated server side) ─────────────────────────────────
local function panelData()
    return {
        ok = true,
        framework = Bridge.Framework,
        jobs = jobList(),
        limits = Config.Limits,
        protected = Config.ProtectedJobs,
    }
end

Callback.Register('getPanelData', function(src)
    if not Bridge.IsAdmin(src) then return { ok = false, error = 'not authorized' } end
    return panelData()
end)

Callback.Register('saveJob', function(src, payload)
    if not Bridge.IsAdmin(src) then return { ok = false, error = 'not authorized' } end
    if not Util.RateLimit(src, 'saveJob', 1000) then return { ok = false, error = 'slow down' } end

    local job, err = sanitizeJob(type(payload) == 'table' and payload.job or nil)
    if not job then return { ok = false, error = err } end

    local isNew = jobs[job.name] == nil
    if isNew then
        if jobCount() >= Config.Limits.MaxJobs then
            return { ok = false, error = ('max %d jobs reached'):format(Config.Limits.MaxJobs) }
        end
        -- Refuse to clobber jobs owned by the framework config / other resources.
        if not Config.AllowOverwrite and Bridge.JobExists(job.name) then
            return { ok = false, error = ('"%s" already exists outside the creator'):format(job.name) }
        end
    end

    local prev = jobs[job.name]
    job.createdBy = prev and prev.createdBy or (Bridge.GetIdentifier(src) or tostring(src))
    job.createdAt = prev and prev.createdAt or os.time()
    job.updatedAt = os.time()

    local applied, applyErr = Bridge.ApplyJob(job)
    if not applied then return { ok = false, error = applyErr } end

    jobs[job.name] = job
    save()
    -- Online players keeping the job but sitting on a removed grade get clamped.
    Bridge.ReassignPlayers(job.name, #job.grades - 1)
    audit(src, isNew and 'created' or 'updated', job.name)
    return { ok = true, jobs = jobList() }
end)

Callback.Register('deleteJob', function(src, payload)
    if not Bridge.IsAdmin(src) then return { ok = false, error = 'not authorized' } end
    if not Util.RateLimit(src, 'deleteJob', 1000) then return { ok = false, error = 'slow down' } end

    local name = Util.SanitizeJobName(type(payload) == 'table' and payload.name or nil)
    if not name then return { ok = false, error = 'invalid job name' } end
    if protected[name] then return { ok = false, error = ('"%s" is a protected job'):format(name) } end
    if not jobs[name] then return { ok = false, error = 'this job is not managed by the creator' } end

    local ok, err = Bridge.RemoveJob(name)
    if not ok then return { ok = false, error = err } end

    jobs[name] = nil
    save()
    audit(src, 'deleted', name)
    return { ok = true, jobs = jobList() }
end)

-- ── Command ─────────────────────────────────────────────────────────────────
RegisterCommand(Config.Command, function(src)
    if src == 0 then return end -- console can't open a NUI panel
    if not Bridge.IsAdmin(src) then
        Bridge.Notify(src, 'You are not allowed to do that', 'error')
        return
    end
    TriggerClientEvent('nexdev_jobcreator:client:openPanel', src)
end, false)

-- ── Startup: load store & re-apply jobs to the framework ────────────────────
CreateThread(function()
    local content = LoadResourceFile(GetCurrentResourceName(), DATA_FILE)
    local decoded = content and json.decode(content)
    if type(decoded) == 'table' and type(decoded.jobs) == 'table' then
        for name, raw in pairs(decoded.jobs) do
            local job = sanitizeJob(raw)
            if job and job.name == name then
                job.createdBy = raw.createdBy
                job.createdAt = tonumber(raw.createdAt)
                job.updatedAt = tonumber(raw.updatedAt)
                jobs[name] = job
            end
        end
    end

    if Bridge.Framework == 'none' then return end
    Wait(2000) -- let the framework finish booting before re-registering

    local count = 0
    for _, job in pairs(jobs) do
        local ok, err = Bridge.ApplyJob(job)
        if ok then
            count = count + 1
        else
            print(('^1[nexdev_jobcreator] failed to re-apply job "%s": %s^0'):format(job.name, err or '?'))
        end
    end
    if count > 0 then
        Util.Debug(('re-applied %d job(s) to %s'):format(count, Bridge.Framework))
    end
end)
