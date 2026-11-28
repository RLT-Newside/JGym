// Copyright (C) 2024-2026 Justin Marty (RLT-Newside). Licensed under GPL-3.0.

import { X } from 'lucide-react'
import { useState } from 'react'
import type { SetEntry, SetType } from '../../../../types'
import { getProgressionTip, getRepRange } from '../../../../utils/progression'

const SET_TYPE_CYCLE: SetType[] = ['normal', 'warmup', 'drop', 'failure']
const SET_TYPE_LABEL: Record<SetType, string> = { normal: '', warmup: 'Warm', drop: 'Drop', failure: 'Fail' }
const SET_TYPE_CLASS: Record<SetType, string> = {
  normal: 'w-10 text-white/20',
  warmup: 'w-10 rounded bg-sky-400/15 text-sky-300',
  drop: 'w-10 rounded bg-orange-400/15 text-orange-300',
  failure: 'w-10 rounded bg-red-400/15 text-red-300',
}
const SIDE_LABEL = { left: 'L', right: 'R' } as const
const SPOT_OPTIONS = [0, 1, 2, 3, 4, 5]

const formatNumber = (n: number) => (n ? String(n) : '')

interface Props {
  /** Zero-based position of the set among the sets on its side. */
  index: number
  set: SetEntry
  repRange?: string
  onChange: (set: SetEntry) => void
  onDelete: () => void
}

function getRepTip(reps: number, rangeStr: string): { text: string; type: 'success' | 'warning' | 'info' } | null {
  if (reps < 1) return null
  const match = rangeStr.match(/^(\d+)(?:[–-](\d+))?$/)
  if (!match) return null
  const target = match[2] ? parseInt(match[2], 10) : parseInt(match[1], 10)
  const range = getRepRange(target)
  if (!range) {
    const min = parseInt(match[1], 10)
    const max = match[2] ? parseInt(match[2], 10) : min
    return getProgressionTip(reps, { min, max })
  }
  return getProgressionTip(reps, range)
}

export function SetRow({ index, set, repRange, onChange, onDelete }: Props) {
  // Typed text is kept only until the field is left, so input like "72." survives typing.
  // The rest of the time the fields show the set itself: rows are keyed by position, so a
  // row is handed a different set when one above it is deleted or inserted.
  const [weightDraft, setWeightDraft] = useState<string | null>(null)
  const [repsDraft, setRepsDraft] = useState<string | null>(null)
  const weightText = weightDraft ?? formatNumber(set.weight)
  const repsText = repsDraft ?? formatNumber(set.reps)

  const handleWeightChange = (val: string) => {
    const normalized = val.replace(',', '.')
    setWeightDraft(normalized)
    const n = parseFloat(normalized)
    if (!Number.isNaN(n)) onChange({ ...set, weight: n })
  }

  const handleWeightBlur = () => {
    const n = parseFloat(weightText)
    setWeightDraft(null)
    onChange({ ...set, weight: Number.isNaN(n) ? 0 : n })
  }

  const handleRepsChange = (val: string) => {
    setRepsDraft(val)
    const n = parseInt(val, 10)
    if (!Number.isNaN(n)) onChange({ ...set, reps: n, done: n > 0 })
  }

  const handleRepsBlur = () => {
    const n = parseInt(repsText, 10)
    const reps = Number.isNaN(n) ? 0 : n
    setRepsDraft(null)
    onChange({ ...set, reps, done: reps > 0 })
  }

  const currentType: SetType = set.type ?? 'normal'
  const cycleType = () => {
    const next = SET_TYPE_CYCLE[(SET_TYPE_CYCLE.indexOf(currentType) + 1) % SET_TYPE_CYCLE.length]
    onChange({ ...set, type: next })
  }

  const handleSpotChange = (val: string) => {
    const n = parseInt(val, 10)
    onChange({ ...set, spotReps: n > 0 ? n : undefined })
  }

  const repTip = repRange && set.reps > 0 && currentType !== 'warmup' ? getRepTip(set.reps, repRange) : null

  const isWarmup = currentType === 'warmup'
  const label = SET_TYPE_LABEL[currentType] || String(index + 1)
  const spot = set.spotReps ?? 0

  return (
    <div
      className={`border-l-2 rounded-r-md pl-1 ${set.done ? 'opacity-50' : ''} ${isWarmup ? 'border-sky-400/60 bg-sky-400/[0.05]' : 'border-transparent'}`}
    >
      <div className="flex items-center gap-1.5 py-1.5">
        <button
          onClick={cycleType}
          title={set.side ? `${currentType} · ${set.side}` : currentType}
          className={`text-center text-[10px] font-bold font-heading ${SET_TYPE_CLASS[currentType]} hover:opacity-80`}
        >
          {set.side ? (
            <>
              <span className="block leading-tight">{label}</span>
              <span className="block text-[8px] leading-none opacity-70">{SIDE_LABEL[set.side]}</span>
            </>
          ) : (
            label
          )}
        </button>
        <input
          type="text"
          inputMode="numeric"
          value={repsText}
          onChange={(e) => handleRepsChange(e.target.value)}
          onBlur={handleRepsBlur}
          placeholder="Reps"
          className="w-14 bg-white/[0.04] border border-white/[0.08] rounded-lg px-2 py-1.5 text-sm text-center focus:outline-none focus:border-brand/40 focus:bg-white/[0.06]"
        />
        {isWarmup ? (
          <span className="w-8" aria-hidden="true" />
        ) : (
          // The native picker is invisible on top of the chip, so a tap opens it while the chip shows the value.
          <div
            className={`relative w-8 h-7 flex items-center justify-center rounded text-[11px] font-bold font-heading ${spot ? 'bg-violet-400/15 text-violet-300' : 'text-white/20'}`}
          >
            <span aria-hidden="true">{spot ? `+${spot}` : '+'}</span>
            <select
              aria-label="Spot reps"
              value={spot}
              onChange={(e) => handleSpotChange(e.target.value)}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            >
              {SPOT_OPTIONS.map((n) => (
                <option key={n} value={n}>
                  {n === 0 ? 'No spot reps' : `+${n} spot rep${n > 1 ? 's' : ''}`}
                </option>
              ))}
            </select>
          </div>
        )}
        <input
          type="text"
          inputMode="decimal"
          value={weightText}
          onChange={(e) => handleWeightChange(e.target.value)}
          onBlur={handleWeightBlur}
          placeholder="Weight"
          className="w-18 bg-white/[0.04] border border-white/[0.08] rounded-lg px-2 py-1.5 text-sm text-center focus:outline-none focus:border-brand/40 focus:bg-white/[0.06]"
        />
        <button
          onClick={() => onChange({ ...set, unit: set.unit === 'kg' ? 'lbs' : 'kg' })}
          className="text-[10px] px-1.5 py-1 bg-white/[0.06] rounded text-white/50 hover:text-white/80 min-w-[32px]"
        >
          {set.unit}
        </button>
        <button onClick={onDelete} className="p-1.5 rounded hover:bg-red-900/30 text-white/20 hover:text-red-400">
          <X size={14} />
        </button>
      </div>
      {repTip && (
        <p
          className={`text-[10px] pl-8 pb-0.5 ${repTip.type === 'success' ? 'text-green-400/80' : repTip.type === 'warning' ? 'text-orange-400/80' : 'text-white/40'}`}
        >
          {repTip.text}
        </p>
      )}
    </div>
  )
}
