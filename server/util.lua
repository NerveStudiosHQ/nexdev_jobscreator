Util = {}

local rateBuckets = {}

--- Simple per-player rate limiter. Returns true when the call is allowed.
---@param src number
---@param key string
---@param cooldownMs number
function Util.RateLimit(src, key, cooldownMs)
    local id = ('%s:%s'):format(src, key)
    local now = GetGameTimer()
    local last = rateBuckets[id]
    if last and (now - last) < cooldownMs then
        return false
    end
    rateBuckets[id] = now
    return true
end

AddEventHandler('playerDropped', function()
    local src = tostring(source)
    for id in pairs(rateBuckets) do
        if id:sub(1, #src + 1) == src .. ':' then
            rateBuckets[id] = nil
        end
    end
end)

function Util.Clamp(value, min, max)
    value = tonumber(value) or min
    if value < min then return min end
    if value > max then return max end
    return value
end

--- Job name / identifier: lowercase [a-z0-9_], length-capped.
function Util.SanitizeJobName(str)
    if type(str) ~= 'string' then return nil end
    str = str:lower():gsub('[^%a%d_]', ''):sub(1, Config.Limits.NameMax)
    if #str < Config.Limits.NameMin then return nil end
    return str
end

--- Short identifier (job type, grade identifier): lowercase [a-z0-9_].
function Util.SanitizeIdent(str, maxLen)
    if type(str) ~= 'string' then return nil end
    str = str:lower():gsub('[^%a%d_]', ''):sub(1, maxLen or 20)
    if #str == 0 then return nil end
    return str
end

--- Plain text labels: strip control chars & tags, cap length, trim.
function Util.SanitizeLabel(str)
    if type(str) ~= 'string' then return nil end
    str = str:gsub('[%c<>]', ''):sub(1, Config.Limits.LabelMax)
    str = str:match('^%s*(.-)%s*$')
    if #str == 0 then return nil end
    return str
end

function Util.Debug(...)
    if Config.Debug then
        print('^3[nexdev_jobcreator]^0', ...)
    end
end
