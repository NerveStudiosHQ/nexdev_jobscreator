// Mantine-inspired dark primitives, shared style with the nex_watermark panel.
// Strictly black and white: Mantine's dark gray scale with white as the
// only accent.
//   #1a1b1e body · #141517 dark.8 · #25262b dark.6 (surfaces/inputs)
//   #2c2e33 dark.5 (dividers/hover) · #373a40 dark.4 (borders)
//   #c1c2c5 text · #909296 dimmed · #ffffff accent

export function Icon({ name, className = 'w-4 h-4', strokeWidth = 2 }) {
  const paths = {
    close: <path d="M18 6 6 18M6 6l12 12" />,
    check: <path d="M20 6 9 17l-5-5" />,
    plus: <path d="M12 5v14M5 12h14" />,
    trash: (
      <>
        <path d="M3 6h18M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2" />
        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M10 11v6M14 11v6" />
      </>
    ),
    pencil: (
      <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z" />
    ),
    briefcase: (
      <>
        <rect x="2" y="7" width="20" height="14" rx="2" />
        <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
      </>
    ),
    users: (
      <>
        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
      </>
    ),
    layers: (
      <>
        <path d="m12 2 10 5.5L12 13 2 7.5 12 2z" />
        <path d="m2 12.5 10 5.5 10-5.5M2 17.5 22 17.5" strokeWidth="0" />
        <path d="m2 12.5 10 5.5 10-5.5" />
      </>
    ),
    crown: (
      <path d="M2 18h20M4 18 2 7l6 4 4-7 4 7 6-4-2 11H4z" />
    ),
    bank: (
      <>
        <path d="M3 21h18M3 10h18M5 6l7-3 7 3M4 10v11M20 10v11M8 14v3M12 14v3M16 14v3" />
      </>
    ),
    up: <path d="m18 15-6-6-6 6" />,
    down: <path d="m6 9 6 6 6-6" />,
    back: <path d="m15 18-6-6 6-6" />,
    shield: (
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    ),
    alert: (
      <>
        <path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" />
        <path d="M12 9v4M12 17h.01" />
      </>
    ),
  }
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      {paths[name] ?? null}
    </svg>
  )
}

/** Mantine filled button (white). */
export function PrimaryButton({ children, onClick, small, disabled, className = '' }) {
  return (
    <div
      onClick={disabled ? undefined : onClick}
      className={`${small ? 'h-8 px-3.5 text-[13px]' : 'h-9 px-[18px] text-[14px]'} inline-flex items-center justify-center gap-2 bg-white text-black rounded-[8px] font-semibold cursor-pointer whitespace-nowrap hover:bg-white/[0.85] transition-colors ${
        disabled ? 'opacity-40 pointer-events-none' : ''
      } ${className}`}
    >
      {children}
    </div>
  )
}

/** Mantine default variant (dark surface + border); muted = subtle variant. */
export function OutlineButton({ children, onClick, muted, small, disabled, className = '' }) {
  return (
    <div
      onClick={disabled ? undefined : onClick}
      className={`${small ? 'h-8 px-3.5 text-[13px]' : 'h-9 px-[18px] text-[14px]'} inline-flex items-center justify-center gap-2 rounded-[8px] font-medium cursor-pointer whitespace-nowrap transition-colors ${
        muted
          ? 'text-[#909296] hover:bg-[#25262b] hover:text-[#c1c2c5]'
          : 'bg-[#25262b] border border-[#373a40] text-[#c1c2c5] hover:bg-[#2c2e33] hover:text-white'
      } ${disabled ? 'opacity-40 pointer-events-none' : ''} ${className}`}
    >
      {children}
    </div>
  )
}

/** Square icon button used in list rows. danger = red hover state. */
export function IconButton({ icon, onClick, danger, title, className = '' }) {
  return (
    <div
      onClick={onClick}
      title={title}
      className={`flex h-8 w-8 items-center justify-center rounded-[8px] cursor-pointer transition-colors ${
        danger
          ? 'text-[#909296] hover:bg-[#e0313122] hover:text-[#ff6b6b]'
          : 'text-[#909296] hover:bg-[#2c2e33] hover:text-white'
      } ${className}`}
    >
      <Icon name={icon} className="w-4 h-4" strokeWidth={1.75} />
    </div>
  )
}

/** Paper: bordered dark surface holding a group of rows. */
export function Card({ children, className = '' }) {
  return (
    <div className={`rounded-[8px] border border-[#373a40] bg-[#25262b] px-4 ${className}`}>
      <div className="divide-y divide-[#2c2e33]">{children}</div>
    </div>
  )
}

/** Label + description on the left, control on the right. */
export function Row({ label, hint, children }) {
  return (
    <div className="min-h-[54px] flex items-center justify-between gap-4 py-2.5">
      <div className="flex flex-col min-w-0">
        <span className="text-[14px] font-medium text-[#c1c2c5] leading-snug">{label}</span>
        {hint ? <span className="text-[12px] text-[#909296] leading-snug mt-0.5">{hint}</span> : null}
      </div>
      <div className="flex items-center gap-2 flex-shrink-0">{children}</div>
    </div>
  )
}

/** Switch: white filled when on. */
export function Toggle({ checked, onChange, disabled }) {
  return (
    <div
      onClick={disabled ? undefined : () => onChange(!checked)}
      className={`relative w-[42px] h-[24px] rounded-full cursor-pointer transition-colors ${
        checked ? 'bg-white' : 'bg-[#25262b] border border-[#373a40]'
      } ${disabled ? 'opacity-40 pointer-events-none' : ''}`}
    >
      <span
        className={`absolute top-1/2 -translate-y-1/2 h-[18px] w-[18px] rounded-full transition-all shadow-[0_1px_3px_rgba(0,0,0,0.4)] ${
          checked ? 'left-[21px] bg-black' : 'left-[3px] bg-white/70'
        }`}
      />
    </div>
  )
}

/** Small toggle variant for dense grade rows. */
export function MiniToggle({ checked, onChange, title }) {
  return (
    <div
      onClick={() => onChange(!checked)}
      title={title}
      className={`relative w-[34px] h-[20px] rounded-full cursor-pointer transition-colors flex-shrink-0 ${
        checked ? 'bg-white' : 'bg-[#1a1b1e] border border-[#373a40]'
      }`}
    >
      <span
        className={`absolute top-1/2 -translate-y-1/2 h-[14px] w-[14px] rounded-full transition-all ${
          checked ? 'left-[17px] bg-black' : 'left-[3px] bg-white/60'
        }`}
      />
    </div>
  )
}

export function TextField({ value, onChange, placeholder, disabled, width = 'w-[220px]', className = '' }) {
  return (
    <input
      value={value ?? ''}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      disabled={disabled}
      className={`${width} h-9 px-3 bg-[#25262b] border border-[#373a40] rounded-[8px] text-[#c1c2c5] text-[14px] font-normal focus:border-white/40 transition-colors ${
        disabled ? 'opacity-50' : ''
      } ${className}`}
    />
  )
}

/** Numeric input; clamps on blur so typing stays fluid. */
export function NumberField({ value, onChange, min = 0, max = 1000000, width = 'w-[110px]', className = '' }) {
  const clamp = (v) => {
    const n = Math.floor(Number(v))
    if (Number.isNaN(n)) return min
    return Math.max(min, Math.min(max, n))
  }
  return (
    <input
      type="number"
      value={value ?? 0}
      min={min}
      max={max}
      onChange={(e) => onChange(e.target.value === '' ? '' : Number(e.target.value))}
      onBlur={(e) => onChange(clamp(e.target.value))}
      className={`${width} h-9 px-3 bg-[#25262b] border border-[#373a40] rounded-[8px] text-[#c1c2c5] text-[14px] font-normal tabular-nums focus:border-white/40 transition-colors ${className}`}
    />
  )
}

/** Small neutral tag (job name, grade count…). */
export function Badge({ children, className = '' }) {
  return (
    <span
      className={`inline-flex items-center gap-1 h-[22px] px-2 rounded-[6px] bg-[#141517] border border-[#2c2e33] text-[11px] font-medium text-[#909296] whitespace-nowrap ${className}`}
    >
      {children}
    </span>
  )
}
