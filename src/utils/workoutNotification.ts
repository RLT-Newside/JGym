// Copyright (C) 2024-2026 Justin Marty (RLT-Newside). Licensed under GPL-3.0.
import type { Exercise, Session, SessionExerciseEntry, SetEntry } from '../types'
import { formatSet } from './format'
import { calculatePR, getLastSession } from './pr'
import { setNumbers } from './sets'

/** What the ongoing workout notification (lock screen, Now Bar, status bar chip) shows. */
export interface WorkoutNotificationContent {
  /** Exercise of the next set, or the session label once nothing is left to log. */
  title: string
  /** Which set is next, what it was last time and the PR, e.g. "Set 2/3 · Last 8×80kg · PR 10×85kg". */
  text: string
  /** Status bar chip: the weight to load, from last time. */
  chip?: string
  done: number
  total: number
}

// Android shows a status bar chip's text only when it is shorter than 7 characters.
const CHIP_MAX = 6
const SIDE_SUFFIX = { left: ' L', right: ' R' } as const

const isWarmup = (set: SetEntry) => set.type === 'warmup'
const sameKind = (a: SetEntry, b: SetEntry, bySide: boolean) =>
  isWarmup(a) === isWarmup(b) && (!bySide || a.side === b.side)

// The set from last time that matches sets[index]: same position among the sets of the
// same kind (warmup or working) and side. Falls back to ignoring the side when last time
// was logged before the exercise became unilateral.
function lastTimeFor(sets: SetEntry[], index: number, lastSets: SetEntry[]): SetEntry | null {
  const set = sets[index]
  const position = sets.slice(0, index).filter((s) => sameKind(s, set, true)).length
  let candidates = lastSets.filter((s) => sameKind(s, set, true))
  if (candidates.length === 0) candidates = lastSets.filter((s) => sameKind(s, set, false))
  return candidates[position] ?? candidates[candidates.length - 1] ?? null
}

const withoutSide = (set: SetEntry) => formatSet({ ...set, side: undefined })

function chipFor(set: SetEntry): string | undefined {
  if (set.weight <= 0) return undefined
  const withUnit = `${set.weight}${set.unit}`
  return withUnit.length <= CHIP_MAX ? withUnit : String(set.weight)
}

function describeSet(sets: SetEntry[], index: number, exercise: Exercise, sessions: Session[]) {
  const set = sets[index]
  const side = set.side ? SIDE_SUFFIX[set.side] : ''
  const onSide = sets.filter((s) => s.side === set.side).length
  const label = isWarmup(set) ? `Warmup${side}` : `Set ${setNumbers(sets)[index]}/${onSide}${side}`
  const last = getLastSession(exercise.id, sessions, exercise.progressResetAt)
  const lastSet = last ? lastTimeFor(sets, index, last.sets) : null
  const pr = calculatePR(exercise.id, sessions, exercise.progressResetAt)
  const parts = [label]
  if (lastSet) parts.push(`Last ${withoutSide(lastSet)}`)
  if (pr) parts.push(`PR ${withoutSide(pr)}`)
  if (!lastSet && !pr) parts.push('No history yet')
  return { text: parts.join(' · '), chip: lastSet ? chipFor(lastSet) : undefined }
}

/**
 * Content for the notification shown while a workout runs. The next set is the first one
 * not logged yet, in the first exercise that is not finished.
 */
export function buildWorkoutNotification(
  entries: SessionExerciseEntry[],
  exercises: Exercise[],
  sessions: Session[],
  label: string,
): WorkoutNotificationContent {
  const total = entries.reduce((n, e) => n + e.sets.length, 0)
  const done = entries.reduce((n, e) => n + e.sets.filter((s) => e.finished || s.done).length, 0)

  for (const entry of entries) {
    if (entry.finished) continue
    const exercise = exercises.find((e) => e.id === entry.exerciseId)
    const index = entry.sets.findIndex((s) => !s.done)
    if (!exercise || index === -1) continue
    return { title: exercise.name, ...describeSet(entry.sets, index, exercise, sessions), done, total }
  }

  return {
    title: label || 'Training Session',
    text: entries.length > 0 ? 'All sets logged' : 'No exercises yet',
    chip: undefined,
    done,
    total,
  }
}
