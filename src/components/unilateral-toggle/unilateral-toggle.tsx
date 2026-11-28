// Copyright (C) 2024-2026 Justin Marty (RLT-Newside). Licensed under GPL-3.0.

interface Props {
  value: boolean
  onChange: (unilateral: boolean) => void
}

const OPTION = 'flex-1 text-xs py-2 rounded-lg font-medium transition-colors'
const IDLE = 'bg-white/[0.06] text-white/40 hover:bg-white/[0.1]'

/** Bilateral vs unilateral: unilateral exercises log every set as a left/right pair. */
export function UnilateralToggle({ value, onChange }: Props) {
  return (
    <div>
      <label className="label-caption block mb-2">Sides</label>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => onChange(false)}
          className={`${OPTION} ${!value ? 'bg-white/[0.12] text-white/70' : IDLE}`}
        >
          Bilateral
        </button>
        <button
          type="button"
          onClick={() => onChange(true)}
          className={`${OPTION} ${value ? 'bg-brand/20 text-brand' : IDLE}`}
        >
          Unilateral (L/R)
        </button>
      </div>
    </div>
  )
}
