fx_version 'cerulean'
game 'gta5'
lua54 'yes'

name 'nexdev_jobcreator'
author 'nex.dev'
description 'In-game job creator for admins (ESX / QBCore / QBX)'
version '1.0.0'

ui_page 'web/build/index.html'

shared_scripts {
    'config.lua',
}

client_scripts {
    'client/callback.lua',
    'client/bridge.lua',
    'client/main.lua',
}

server_scripts {
    'server/util.lua',
    'server/bridge.lua',
    'server/callback.lua',
    'server/jobs.lua',
}

files {
    'web/build/index.html',
    'web/build/assets/*',
}
