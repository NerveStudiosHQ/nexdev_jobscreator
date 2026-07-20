# nexdev_jobcreator

In-game job creator for FiveM admins. One panel, three frameworks — **QBX (qbx_core)**, **QBCore (qb-core)** and **ESX (es_extended)** — with grades written exactly the way each framework expects them (`isboss`, `bankAuth`, ESX `boss` grade identifier, salaries, etc.).

## Features

- `/jobcreator` opens a dark NUI panel (nex_watermark visual style) — **admins only, verified server side**.
- Create, edit and delete jobs with a full grade editor: name, payment/salary, boss toggle, bank-auth toggle, reorder grades.
- Framework auto-detection (`qbx_core` → `qb-core` → `es_extended`) or pin it in `config.lua`.
- Jobs persist in `data/jobs.json` and are re-applied to the framework on every restart (QB/QBX jobs live in memory; ESX societies are re-registered each boot).
- ESX: grades are written to `jobs` / `job_grades` via oxmysql, `ESX.RefreshJobs()` is called, and (optionally) `esx_society` + addon account/datastore/inventory rows are created for jobs with a boss grade.
- Deleting a job reassigns every player holding it (online for all frameworks; offline too on ESX) to `unemployed`; shrinking a job's grades clamps online players to the top remaining grade.
- Optional Discord audit log of every create/update/delete.

## Grade mapping

| Neutral (panel)     | QBX (`qbx_core`)              | QBCore (`qb-core`)              | ESX (`es_extended`)                          |
| ------------------- | ----------------------------- | ------------------------------- | -------------------------------------------- |
| grade order         | `grades[0..n]` (number keys)  | `grades['0'..'n']` (string keys)| `job_grades.grade` 0..n                      |
| grade name          | `name`                        | `name`                          | `label` (identifier auto-slugged into `name`)|
| payment             | `payment`                     | `payment`                       | `salary`                                     |
| boss                | `isboss = true`               | `isboss = true`                 | grade `name = 'boss'` (esx_society convention)|
| bank access         | `bankAuth = true`             | `bankAuth = true`               | — (boss grade covers it)                     |
| default duty        | `defaultDuty`                 | `defaultDuty`                   | —                                            |
| off-duty pay        | `offDutyPay`                  | `offDutyPay`                    | —                                            |
| job type            | `type`                        | `type`                          | —                                            |

## Installation

1. Drop the resource in your resources folder and `ensure nexdev_jobcreator` **after** your framework (and after `oxmysql` on ESX).
2. Build the UI once (output is committed to `web/build` after building):
   ```
   cd web
   npm install
   npm run build
   ```
3. Grant access — either give your admin group the ace:
   ```
   add_ace group.admin nexdev_jobcreator.admin allow
   ```
   or rely on the framework groups in `Config.AdminPermission.Groups` (`admin`, `superadmin`, `god` by default).
4. (Optional) Discord audit log — as a convar so it never reaches clients:
   ```
   set nexdev_jobcreator:webhook "https://discord.com/api/webhooks/…"
   ```

ESX requires **oxmysql** (job data lives in the `jobs` / `job_grades` tables).

## Security model

- The panel opens only through a server event fired by the admin-gated command; the NUI itself has no authority.
- **Every** mutating callback re-checks `Bridge.IsAdmin` (ace permission first, then framework group) on the server — a spoofed NUI/event cannot pass it.
- Every payload field is sanitized and clamped server side (job/grade names, label lengths, payment bounds, grade & job counts); UI validation is cosmetic only.
- All callbacks are rate limited per player; the callback registry rejects malformed requests.
- Protected job names (`Config.ProtectedJobs`, default `unemployed`, `police`, `ambulance`) can never be created, overwritten or deleted.
- Jobs that already exist in the framework but weren't created by this resource are refused unless `Config.AllowOverwrite = true`.
- ESX SQL is fully parameterized (no string concatenation), and the webhook URL stays in a convar, never in shared config.
- Every change is printed to the server console and optionally sent to the Discord webhook with the acting admin's name + identifier.

## Config highlights (`config.lua`)

| Key                       | Default        | Purpose                                             |
| ------------------------- | -------------- | --------------------------------------------------- |
| `Config.Framework`        | `'auto'`       | `'auto' \| 'esx' \| 'qb' \| 'qbx'`                  |
| `Config.Command`          | `'jobcreator'` | Command that opens the panel                        |
| `Config.AdminPermission`  | ace + groups   | Who counts as admin (server side)                   |
| `Config.Limits`           | —              | Max jobs/grades/payment, name & label lengths       |
| `Config.ProtectedJobs`    | see above      | Names the panel must never touch                    |
| `Config.AllowOverwrite`   | `false`        | Allow clobbering jobs owned by the framework config |
| `Config.ESX.CreateSociety`| `true`         | Auto-create esx_society rows for boss jobs          |
