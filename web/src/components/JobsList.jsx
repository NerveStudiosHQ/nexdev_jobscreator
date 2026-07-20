import { useState } from 'react'
import { t } from '../locale.js'
import { Icon, Badge, IconButton } from './controls.jsx'

function JobRow({ job, onEdit, onDelete, busy }) {
  const [confirm, setConfirm] = useState(false)
  const bossCount = job.grades.filter((g) => g.isboss).length

  return (
    <div
      className="group flex items-center gap-3 rounded-[8px] border border-[#373a40] bg-[#25262b] px-4 py-3 hover:bg-[#2c2e33] transition-colors cursor-pointer"
      onClick={() => onEdit(job)}
      onMouseLeave={() => setConfirm(false)}
    >
      <div className="flex h-9 w-9 items-center justify-center rounded-[8px] bg-[#141517] border border-[#2c2e33] flex-shrink-0">
        <Icon name="briefcase" className="w-4 h-4 text-[#909296]" strokeWidth={1.75} />
      </div>
      <div className="flex flex-col min-w-0 flex-1">
        <span className="text-[14px] font-medium text-white truncate leading-snug">{job.label}</span>
        <span className="text-[12px] text-[#909296] leading-snug">
          {job.grades.length === 1 ? t('jobs.grades_one') : t('jobs.grades_many', job.grades.length)}
          {job.type ? ` · ${job.type}` : ''}
        </span>
      </div>
      <Badge>{job.name}</Badge>
      {bossCount > 0 && (
        <Badge className="text-[#c1c2c5]">
          <Icon name="crown" className="w-3 h-3" strokeWidth={1.75} />
          {t('jobs.boss')}
        </Badge>
      )}
      <div className="flex items-center gap-1 flex-shrink-0" onClick={(e) => e.stopPropagation()}>
        <IconButton icon="pencil" title={t('jobs.edit')} onClick={() => onEdit(job)} />
        {confirm ? (
          <div
            onClick={() => !busy && onDelete(job.name)}
            className="flex h-8 items-center px-2.5 rounded-[8px] bg-[#e0313122] text-[#ff6b6b] text-[12px] font-semibold cursor-pointer hover:bg-[#e0313133] transition-colors"
          >
            {t('jobs.confirm_delete')}
          </div>
        ) : (
          <IconButton icon="trash" danger title={t('jobs.delete')} onClick={() => setConfirm(true)} />
        )}
      </div>
    </div>
  )
}

export default function JobsList({ jobs, onEdit, onDelete, busy }) {
  if (!jobs.length) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-2 text-center py-10">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#25262b] border border-[#373a40]">
          <Icon name="briefcase" className="w-5 h-5 text-[#909296]" strokeWidth={1.5} />
        </div>
        <span className="text-[14px] font-medium text-[#c1c2c5] mt-1">{t('jobs.empty_title')}</span>
        <span className="text-[12px] text-[#909296]">{t('jobs.empty_hint')}</span>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-2">
      {jobs.map((job) => (
        <JobRow key={job.name} job={job} onEdit={onEdit} onDelete={onDelete} busy={busy} />
      ))}
    </div>
  )
}
