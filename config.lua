Config = {}

-- ═══════════════════════════════════════════════════════════════════════════
-- FRAMEWORK
-- ═══════════════════════════════════════════════════════════════════════════
-- 'auto' detects qbx_core > qb-core > es_extended at runtime.
Config.Framework = 'auto' -- 'auto' | 'esx' | 'qb' | 'qbx'

-- ═══════════════════════════════════════════════════════════════════════════
-- COMMAND & PERMISSIONS
-- ═══════════════════════════════════════════════════════════════════════════
Config.Command = 'jobcreator' -- opens the creator panel (admins only)

-- Who may open the panel / create / edit / delete jobs.
-- Checked SERVER SIDE ONLY — the client is never trusted.
Config.AdminPermission = {
    Ace = 'nexdev_jobcreator.admin',          -- add_ace group.admin nexdev_jobcreator.admin allow
    Groups = { 'admin', 'superadmin', 'god' } -- framework admin groups that also pass
}

-- ═══════════════════════════════════════════════════════════════════════════
-- LIMITS (every value is enforced server side)
-- ═══════════════════════════════════════════════════════════════════════════
Config.Limits = {
    MaxJobs    = 50,      -- jobs this resource may manage
    MaxGrades  = 25,      -- grades per job
    MaxPayment = 100000,  -- max payment / salary per grade
    NameMin    = 2,       -- job name (identifier) length
    NameMax    = 40,
    LabelMax   = 48,      -- job label / grade name length
}

-- Job names that can NEVER be created, overwritten or deleted from the panel.
Config.ProtectedJobs = { 'unemployed', 'police', 'ambulance' }

-- Allow overwriting jobs that already exist in the framework but were not
-- created by this resource (e.g. jobs from qbx_core/jobs.lua or the ESX DB).
-- Leave false so the panel can only touch its own jobs.
Config.AllowOverwrite = false

-- Job players are moved to when their job gets deleted.
Config.UnemployedJob = 'unemployed'

-- ═══════════════════════════════════════════════════════════════════════════
-- ESX SPECIFICS
-- ═══════════════════════════════════════════════════════════════════════════
Config.ESX = {
    -- When a job has a boss grade, also create the esx_society rows
    -- (addon_account / datastore / addon_inventory) and register the society,
    -- so boss menus & society money work out of the box.
    CreateSociety = true,
}

-- ═══════════════════════════════════════════════════════════════════════════
-- MISC
-- ═══════════════════════════════════════════════════════════════════════════
-- Discord audit log. NOT stored here on purpose — set it as a convar so it
-- never reaches clients:  set nexdev_jobcreator:webhook "https://discord.com/api/webhooks/..."
Config.Debug = false
