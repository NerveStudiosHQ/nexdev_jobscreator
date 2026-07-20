import { t } from '../locale.js'
import { Icon, IconButton, MiniToggle, TextField, NumberField, OutlineButton } from './controls.jsx'

// Dense editable grade table. Index in the array IS the grade number
// (row 0 = grade 0), so reordering rows reorders the actual grades.
export default function GradesEditor({ grades, esx, maxGrades, maxPayment, onChange }) {
  const patch = (i, p) => onChange(grades.map((g, gi) => (gi === i ? { ...g, ...p } : g)))

  const move = (i, dir) => {
    const j = i + dir
    if (j < 0 || j >= grades.length) return
    const next = [...grades]
    ;[next[i], next[j]] = [next[j], next[i]]
    onChange(next)
  }

  const remove = (i) => onChange(grades.filter((_, gi) => gi !== i))

  const add = () =>
    onChange([...grades, { name: '', payment: 50, isboss: false, bankAuth: false }])

  return (
    <div className="flex flex-col gap-2">
      {/* Column headers */}
      <div className="flex items-center gap-2 px-3 text-[11px] font-semibold uppercase tracking-wide text-[#5c5f66]">
        <span className="w-[34px] flex-shrink-0">#</span>
        <span className="flex-1">{t('grades.grade')}</span>
        <span className="w-[96px] flex-shrink-0">{esx ? t('grades.salary') : t('grades.payment')}</span>
        <span className="w-[34px] text-center flex-shrink-0" title="isboss">{t('grades.boss')}</span>
        {!esx && (
          <span className="w-[34px] text-center flex-shrink-0" title="bankAuth">{t('grades.bank')}</span>
        )}
        <span className="w-[100px] flex-shrink-0" />
      </div>

      {grades.map((g, i) => (
        <div
          key={i}
          className="flex items-center gap-2 rounded-[8px] border border-[#373a40] bg-[#25262b] px-3 py-2"
        >
          <span className="w-[34px] flex-shrink-0 text-[13px] font-semibold text-[#909296] tabular-nums">
            {i}
          </span>
          <TextField
            value={g.name}
            onChange={(v) => patch(i, { name: v })}
            placeholder={t('grades.name_ph')}
            width="flex-1 min-w-0"
            className="!h-8 !bg-[#1a1b1e]"
          />
          <NumberField
            value={g.payment}
            onChange={(v) => patch(i, { payment: v })}
            min={0}
            max={maxPayment}
            width="w-[96px]"
            className="!h-8 !bg-[#1a1b1e]"
          />
          <div className="w-[34px] flex justify-center flex-shrink-0">
            <MiniToggle checked={g.isboss} onChange={(v) => patch(i, { isboss: v, bankAuth: v ? true : g.bankAuth })} title="isboss" />
          </div>
          {!esx && (
            <div className="w-[34px] flex justify-center flex-shrink-0">
              <MiniToggle checked={g.bankAuth} onChange={(v) => patch(i, { bankAuth: v })} title="bankAuth" />
            </div>
          )}
          <div className="flex items-center w-[100px] justify-end flex-shrink-0">
            <IconButton icon="up" title="Move up" onClick={() => move(i, -1)} className={i === 0 ? 'opacity-30 pointer-events-none' : ''} />
            <IconButton icon="down" title="Move down" onClick={() => move(i, 1)} className={i === grades.length - 1 ? 'opacity-30 pointer-events-none' : ''} />
            <IconButton
              icon="trash"
              danger
              title={t('jobs.delete')}
              onClick={() => remove(i)}
              className={grades.length <= 1 ? 'opacity-30 pointer-events-none' : ''}
            />
          </div>
        </div>
      ))}

      <div className="flex items-center justify-between mt-1">
        <span className="px-1 text-[12px] leading-relaxed text-[#909296]">
          {esx ? t('grades.esx_note') : t('grades.qb_note')}
        </span>
        <OutlineButton small onClick={add} disabled={grades.length >= maxGrades}>
          <Icon name="plus" className="w-3.5 h-3.5" strokeWidth={2} />
          {grades.length >= maxGrades ? t('grades.max_reached') : t('grades.add')}
        </OutlineButton>
      </div>
    </div>
  )
}
