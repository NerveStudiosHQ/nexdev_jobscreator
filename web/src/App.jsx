import { useEffect, useRef, useState } from 'react'
import { t } from './locale.js'
import { nui, isBrowser } from './nui.js'
import {
  Icon,
  Card,
  Row,
  Toggle,
  TextField,
  PrimaryButton,
  OutlineButton,
  Badge,
} from './components/controls.jsx'
import JobsList from './components/JobsList.jsx'
import GradesEditor from './components/GradesEditor.jsx'

const FRAMEWORK_LABELS = { esx: 'ESX', qb: 'QBCore', qbx: 'QBX', none: 'No framework' }
const DEFAULT_LIMITS = { MaxJobs: 50, MaxGrades: 25, MaxPayment: 100000, NameMin: 2, NameMax: 40, LabelMax: 48 }

const newJob = () => ({
  name: '',
  label: '',
  type: '',
  defaultDuty: true,
  offDutyPay: false,
  grades: [
    { name: 'Employee', payment: 50, isboss: false, bankAuth: false },
    { name: 'Boss', payment: 100, isboss: true, bankAuth: true },
  ],
})

const slugify = (s) =>
  String(s || '')
    .toLowerCase()
    .replace(/[^a-z0-9_ ]/g, '')
    .trim()
    .replace(/\s+/g, '_')
    .slice(0, 40)

// Browser-preview fixtures so the panel is workable outside the game.
const MOCK = {
  framework: 'qbx',
  limits: DEFAULT_LIMITS,
  jobs: [
    {
      name: 'trucker',
      label: 'Trucker',
      type: '',
      defaultDuty: true,
      offDutyPay: false,
      grades: [
        { name: 'Driver', payment: 50, isboss: false, bankAuth: false },
        { name: 'Manager', payment: 100, isboss: false, bankAuth: true },
        { name: 'Boss', payment: 150, isboss: true, bankAuth: true },
      ],
    },
  ],
}

const TABS = [
  { id: 'jobs', icon: 'briefcase' },
  { id: 'details', icon: 'pencil', needsDraft: true },
  { id: 'grades', icon: 'users', needsDraft: true },
]

function TabItem({ icon, label, active, disabled, onClick }) {
  return (
    <div
      onClick={disabled ? undefined : onClick}
      className={`flex items-center gap-3 h-10 px-3 rounded-[8px] transition-colors ${
        disabled
          ? 'text-[#5c5f66] cursor-default'
          : active
            ? 'bg-[#2c2e33] text-white cursor-pointer'
            : 'text-[#909296] hover:bg-[#25262b] hover:text-[#c1c2c5] cursor-pointer'
      }`}
    >
      <Icon name={icon} className="w-[18px] h-[18px] flex-shrink-0" strokeWidth={1.75} />
      <span className="text-[14px] font-medium">{label}</span>
    </div>
  )
}

export default function App() {
  const [open, setOpen] = useState(isBrowser)
  const [framework, setFramework] = useState(isBrowser ? MOCK.framework : 'none')
  const [limits, setLimits] = useState(DEFAULT_LIMITS)
  const [jobs, setJobs] = useState(isBrowser ? MOCK.jobs : [])

  const [draft, setDraft] = useState(null) // job being created / edited
  const [isNew, setIsNew] = useState(true)
  const nameTouched = useRef(false)

  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  // Two-phase tab switch (same pattern as the watermark panel): sidebar
  // highlights immediately, old content animates out, then content swaps.
  const [activeTab, setActiveTab] = useState('jobs')
  const [shownTab, setShownTab] = useState('jobs')
  const [tabAnim, setTabAnim] = useState('in')
  const targetRef = useRef('jobs')

  const switchTab = (id) => {
    if (id === targetRef.current) return
    targetRef.current = id
    setActiveTab(id)
    setError('')
    if (id === 'jobs') setDraft(null)
    setTabAnim('out')
    setTimeout(() => {
      setShownTab(targetRef.current)
      setTabAnim('in')
    }, 140)
  }

  // ---- Messages from the Lua client ----
  useEffect(() => {
    const onMessage = (e) => {
      const d = e.data || {}
      if (d.action === 'open') {
        const data = d.data || {}
        setFramework(data.framework || 'none')
        setLimits({ ...DEFAULT_LIMITS, ...(data.limits || {}) })
        setJobs(Array.isArray(data.jobs) ? data.jobs : [])
        setDraft(null)
        setError('')
        setBusy(false)
        targetRef.current = 'jobs'
        setActiveTab('jobs')
        setShownTab('jobs')
        setTabAnim('in')
        setOpen(true)
      } else if (d.action === 'close') {
        setOpen(false)
      }
    }
    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [])

  // ---- ESC closes the panel ----
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== 'Escape' || !open) return
      setOpen(false)
      nui('close')
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  if (!open) return null

  const esx = framework === 'esx'

  const close = () => {
    setOpen(false)
    nui('close')
  }

  const startEdit = (job, fresh) => {
    nameTouched.current = !fresh
    setIsNew(fresh)
    setDraft(
      fresh
        ? newJob()
        : {
            ...job,
            type: job.type || '',
            grades: job.grades.map((g) => ({
              name: g.name,
              payment: g.payment,
              isboss: !!g.isboss,
              bankAuth: !!g.bankAuth,
            })),
          }
    )
    setError('')
    targetRef.current = 'details'
    setActiveTab('details')
    setShownTab('details')
    setTabAnim('in')
  }

  const patchDraft = (p) => setDraft((d) => ({ ...d, ...p }))

  const validate = (job) => {
    if (!job.label.trim()) return t('errors.label_required')
    if (!/^[a-z0-9_]{2,}$/.test(job.name)) return t('errors.name_invalid')
    if (!job.grades.length) return t('errors.no_grades')
    if (job.grades.some((g) => !String(g.name).trim())) return t('errors.grade_name')
    return null
  }

  const save = async () => {
    if (busy || !draft) return
    const job = {
      ...draft,
      name: slugify(draft.name).replace(/_+/g, '_'),
      grades: draft.grades.map((g) => ({
        ...g,
        payment: Math.max(0, Math.min(limits.MaxPayment, Math.floor(Number(g.payment) || 0))),
      })),
    }
    const err = validate(job)
    if (err) return setError(err)

    setBusy(true)
    setError('')
    const resp = await nui('saveJob', { job })
    setBusy(false)
    if (resp?.ok) {
      if (Array.isArray(resp.jobs)) setJobs(resp.jobs)
      switchTab('jobs')
    } else {
      setError(resp?.error || 'Save failed')
    }
  }

  const deleteJob = async (name) => {
    if (busy) return
    setBusy(true)
    const resp = await nui('deleteJob', { name })
    setBusy(false)
    if (resp?.ok && Array.isArray(resp.jobs)) setJobs(resp.jobs)
    else if (resp?.error) setError(resp.error)
  }

  const editing = draft !== null
  const inList = shownTab === 'jobs'

  return (
    <div className={`relative h-full w-full ${isBrowser ? 'browser-bg' : ''}`}>
      <div className="pointer-events-auto absolute inset-0 flex items-center justify-center p-6 nex-fade-in">
        <div
          className="nex-panel-in relative w-[840px] max-w-full flex flex-col overflow-hidden rounded-[12px] border border-[#2c2e33] bg-[#1a1b1e] text-[#c1c2c5] shadow-[0_20px_60px_rgba(0,0,0,0.65)]"
          style={{ height: 'min(540px, 90vh)' }}
        >
          {/* Header */}
          <div className="flex items-center justify-between h-[56px] px-4 border-b border-[#2c2e33] bg-[#141517] flex-shrink-0">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-[8px] bg-[#25262b] border border-[#373a40]">
                <Icon name="briefcase" className="w-4 h-4 text-white" strokeWidth={1.75} />
              </div>
              <span className="text-[14px] font-semibold text-white whitespace-nowrap">{t('title')}</span>
              <Badge className="ml-1">
                <Icon name="shield" className="w-3 h-3" strokeWidth={1.75} />
                {FRAMEWORK_LABELS[framework] || framework}
              </Badge>
            </div>
            <div
              onClick={close}
              className="flex h-8 w-8 items-center justify-center rounded-[8px] text-[#909296] cursor-pointer hover:bg-[#25262b] hover:text-white transition-colors"
            >
              <Icon name="close" className="w-4 h-4" />
            </div>
          </div>

          {/* Body */}
          <div className="flex flex-1 min-h-0">
            {/* Sidebar */}
            <div className="relative w-[200px] flex-shrink-0 flex flex-col border-r border-[#2c2e33] bg-[#141517] p-3">
              <div className="flex flex-col gap-1">
                {TABS.map((tab) => (
                  <TabItem
                    key={tab.id}
                    icon={tab.icon}
                    label={tab.id === 'details' && draft ? (isNew ? t('tabs.details') : draft.label || t('tabs.details')) : t(`tabs.${tab.id}`)}
                    active={activeTab === tab.id}
                    disabled={tab.needsDraft && !editing}
                    onClick={() => switchTab(tab.id)}
                  />
                ))}
              </div>
            </div>

            {/* Content */}
            <div className="relative flex-1 flex flex-col min-w-0">
              <div
                key={shownTab}
                className={`${tabAnim === 'out' ? 'nex-tab-out' : 'nex-tab-in'} flex-1 overflow-y-auto [scrollbar-gutter:stable] px-5 pt-5 pb-4 flex flex-col gap-3 min-h-0`}
              >
                {shownTab === 'jobs' && (
                  <JobsList jobs={jobs} busy={busy} onEdit={(job) => startEdit(job, false)} onDelete={deleteJob} />
                )}

                {shownTab === 'details' && draft && (
                  <>
                    <Card>
                      <Row label={t('details.label')} hint={t('details.label_hint')}>
                        <TextField
                          value={draft.label}
                          onChange={(v) => {
                            const p = { label: v }
                            if (isNew && !nameTouched.current) p.name = slugify(v)
                            patchDraft(p)
                          }}
                          placeholder={t('details.label_ph')}
                        />
                      </Row>
                      <Row
                        label={t('details.name')}
                        hint={isNew ? t('details.name_hint') : t('details.name_locked_hint')}
                      >
                        <TextField
                          value={draft.name}
                          onChange={(v) => {
                            nameTouched.current = true
                            patchDraft({ name: slugify(v) })
                          }}
                          placeholder={t('details.name_ph')}
                          disabled={!isNew}
                        />
                      </Row>
                      {!esx && (
                        <Row label={t('details.type')} hint={t('details.type_hint')}>
                          <TextField
                            value={draft.type}
                            onChange={(v) => patchDraft({ type: slugify(v) })}
                            placeholder={t('details.type_ph')}
                          />
                        </Row>
                      )}
                    </Card>
                    {!esx ? (
                      <Card>
                        <Row label={t('details.duty')} hint={t('details.duty_hint')}>
                          <Toggle checked={draft.defaultDuty} onChange={(v) => patchDraft({ defaultDuty: v })} />
                        </Row>
                        <Row label={t('details.offduty_pay')} hint={t('details.offduty_pay_hint')}>
                          <Toggle checked={draft.offDutyPay} onChange={(v) => patchDraft({ offDutyPay: v })} />
                        </Row>
                      </Card>
                    ) : (
                      <p className="px-1 text-[12px] leading-relaxed text-[#909296]">{t('details.esx_note')}</p>
                    )}
                  </>
                )}

                {shownTab === 'grades' && draft && (
                  <GradesEditor
                    grades={draft.grades}
                    esx={esx}
                    maxGrades={limits.MaxGrades}
                    maxPayment={limits.MaxPayment}
                    onChange={(grades) => patchDraft({ grades })}
                  />
                )}
              </div>

              {/* Footer */}
              <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-t border-[#2c2e33]">
                {inList ? (
                  <>
                    <span className="text-[12px] text-[#909296]">
                      {jobs.length === 1 ? t('jobs.count_one') : t('jobs.count_many', jobs.length)}
                      {error ? <span className="text-[#ff6b6b] font-medium ml-2">{error}</span> : null}
                    </span>
                    <PrimaryButton onClick={() => startEdit(null, true)} disabled={jobs.length >= limits.MaxJobs}>
                      <Icon name="plus" className="w-4 h-4" strokeWidth={2} />
                      {t('jobs.new_job')}
                    </PrimaryButton>
                  </>
                ) : (
                  <>
                    <span className="flex items-center gap-1.5 text-[12px] text-[#ff6b6b] font-medium min-w-0 truncate">
                      {error ? (
                        <>
                          <Icon name="alert" className="w-3.5 h-3.5 flex-shrink-0" strokeWidth={1.75} />
                          {error}
                        </>
                      ) : null}
                    </span>
                    <div className="flex items-center gap-2">
                      <OutlineButton onClick={() => switchTab('jobs')}>{t('footer.cancel')}</OutlineButton>
                      <PrimaryButton onClick={save} disabled={busy}>
                        {busy ? t('footer.saving') : isNew ? t('footer.create') : t('footer.save')}
                      </PrimaryButton>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
