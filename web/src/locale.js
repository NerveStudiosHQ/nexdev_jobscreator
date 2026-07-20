// UI strings with English defaults. Kept in one place so translating the
// panel is a single-file job.
export const STRINGS = {
  title: 'Job Creator',
  tabs: {
    jobs: 'Jobs',
    details: 'Details',
    grades: 'Grades',
  },
  jobs: {
    empty_title: 'No jobs yet',
    empty_hint: 'Create your first job with the button below.',
    grades_one: '1 grade',
    grades_many: '%d grades',
    boss: 'boss',
    edit: 'Edit',
    delete: 'Delete',
    confirm_delete: 'Confirm?',
    new_job: 'New job',
    count_one: '1 job',
    count_many: '%d jobs',
  },
  details: {
    label: 'Job label',
    label_hint: 'Display name players see',
    label_ph: 'e.g. Trucker',
    name: 'Job name',
    name_hint: 'Identifier — lowercase letters, numbers, underscore',
    name_locked_hint: 'The identifier cannot change after creation',
    name_ph: 'e.g. trucker',
    type: 'Job type',
    type_hint: 'Optional — leo, ems, mechanic…',
    type_ph: 'none',
    duty: 'Default duty',
    duty_hint: 'Players spawn on duty',
    offduty_pay: 'Off-duty pay',
    offduty_pay_hint: 'Paychecks continue while off duty',
    esx_note: 'Duty & off-duty pay are QBCore / QBX concepts — ESX ignores them.',
  },
  grades: {
    grade: 'Grade',
    name_ph: 'Grade name',
    payment: 'Payment',
    salary: 'Salary',
    boss: 'Boss',
    bank: 'Bank',
    add: 'Add grade',
    esx_note: "Boss grades are saved with the identifier 'boss' so esx_society boss menus work.",
    qb_note: 'Boss unlocks the boss menu; Bank grants society bank access (bankAuth).',
    max_reached: 'Grade limit reached',
  },
  errors: {
    label_required: 'Enter a job label',
    name_invalid: 'Job name must be at least 2 characters (a-z, 0-9, _)',
    grade_name: 'Every grade needs a name',
    no_grades: 'Add at least one grade',
  },
  footer: {
    save: 'Save job',
    create: 'Create job',
    cancel: 'Cancel',
    back: 'Back to jobs',
    saving: 'Saving…',
  },
}

export function t(path, ...args) {
  let node = STRINGS
  for (const part of path.split('.')) {
    node = node?.[part]
    if (node === undefined) return path
  }
  if (typeof node === 'string' && args.length) {
    let i = 0
    return node.replace(/%d|%s/g, () => String(args[i++]))
  }
  return node
}
