// Copyright (C) 2024-2026 Justin Marty (RLT-Newside). Licensed under GPL-3.0.
import type { Exercise, SetEntry, SetSide } from '../types'

type Sidedness = Pick<Exercise, 'unilateral'>

const SIDES: SetSide[] = ['left', 'right']

/** One logical set: the set itself, or a left/right pair when the exercise is unilateral. */
export function expandForSides(exercise: Sidedness, set: SetEntry): SetEntry[] {
  return exercise.unilateral ? SIDES.map((side) => ({ ...set, side })) : [{ ...set }]
}

/** Display number of each set: its position among the sets on the same side, so both halves of a pair share it. */
export function setNumbers(sets: SetEntry[]): number[] {
  const counts: Record<string, number> = {}
  return sets.map((set) => {
    const key = set.side ?? 'both'
    counts[key] = (counts[key] ?? 0) + 1
    return counts[key]
  })
}

/**
 * Adds one more set — a left/right pair for a unilateral exercise — copying reps,
 * weight and type of the latest set on the same side. Done and spot reps are
 * not copied: they describe how that set went, not the plan for the next one.
 * A warmup goes in front of the first working set.
 */
export function addSet(sets: SetEntry[], exercise: Sidedness, type?: 'warmup'): SetEntry[] {
  const latest = sets[sets.length - 1]
  const latestOn = (side: SetSide) => sets.findLast((s) => s.side === side) ?? latest
  const copyOf = (from: SetEntry | undefined): SetEntry =>
    from
      ? { reps: from.reps, weight: from.weight, unit: from.unit, type: type ?? from.type }
      : { reps: 0, weight: 0, unit: 'kg', type }
  const added = exercise.unilateral ? SIDES.map((side) => ({ ...copyOf(latestOn(side)), side })) : [copyOf(latest)]
  if (type !== 'warmup') return [...sets, ...added]
  const firstWorking = sets.findIndex((s) => s.type !== 'warmup')
  const at = firstWorking === -1 ? sets.length : firstWorking
  return [...sets.slice(0, at), ...added, ...sets.slice(at)]
}

/**
 * Reshapes the sets of an entry whose exercise was swapped for one with a different
 * unilateral setting. Only sets not logged yet change; logged sets keep what was done.
 */
export function matchSides(sets: SetEntry[], unilateral: boolean): SetEntry[] {
  return sets.flatMap((set, i) => {
    if (set.done) return [set]
    if (unilateral) return set.side ? [set] : expandForSides({ unilateral }, set)
    if (!set.side) return [set]
    const prev = sets[i - 1]
    if (set.side === 'right' && prev?.side === 'left' && !prev.done) return []
    const { side: _side, ...single } = set
    return [single]
  })
}
