-- Panel lifecycle. The panel only ever opens through the server event fired by
-- the admin-gated command, and every NUI callback is forwarded to the server
-- where authorization + validation happen again — this file holds no authority.
local Panel = { open = false }

function Panel.Open()
    if Panel.open then return end
    local data = Callback.Await('getPanelData')
    if not data or not data.ok then
        Bridge.Notify(data and data.error or 'Panel data unavailable — try again', 'error')
        return
    end
    Panel.open = true
    SetNuiFocus(true, true)
    SendNUIMessage({ action = 'open', data = data })
end

function Panel.Close()
    if not Panel.open then return end
    Panel.open = false
    SetNuiFocus(false, false)
    SendNUIMessage({ action = 'close' })
end

RegisterNetEvent('nexdev_jobcreator:client:openPanel', function()
    Panel.Open()
end)

-- ── NUI callbacks ───────────────────────────────────────────────────────────
RegisterNUICallback('close', function(_, cb)
    Panel.Close()
    cb({ ok = true })
end)

RegisterNUICallback('saveJob', function(data, cb)
    cb(Callback.Await('saveJob', data) or { ok = false, error = 'timeout' })
end)

RegisterNUICallback('deleteJob', function(data, cb)
    cb(Callback.Await('deleteJob', data) or { ok = false, error = 'timeout' })
end)

-- ── QoL ─────────────────────────────────────────────────────────────────────
CreateThread(function()
    TriggerEvent('chat:addSuggestion', '/' .. Config.Command, 'Open the job creator (admins only)')
end)

AddEventHandler('onResourceStop', function(res)
    if res == GetCurrentResourceName() then
        SetNuiFocus(false, false)
    end
end)
