// Copyright (C) 2024-2026 Justin Marty (RLT-Newside). Licensed under GPL-3.0.
import { MUSCLE_CATEGORIES, type MuscleGroup, type Session, type SetEntry } from '../../src/types/index.ts'
import type { TrainingData } from './data.ts'

const LB_IN_KG = 0.45359237
const DAY_MS = 86_400_000
const WEEK_MS = 7 * DAY_MS

const round1 = (n: number) => Math.round(n * 10) / 10
const toKg = (weight: number, unit: string) => (unit === 'lbs' ? weight * LB_IN_KG : weight)

// Volume, PRs and 1RM estimates count working sets: own reps logged, no warmups. Spot reps
// are help from someone else, so they count for none of these, as in the app.
const isWorkingSet = (set: SetEntry) => set.type !== 'warmup' && set.reps > 0
const workingSets = (sets: SetEntry[] | undefined) => (sets ?? []).filter(isWorkingSet)
const setVolume = (set: SetEntry) => toKg(set.weight, set.unit) * set.reps
// Epley formula.
const estimateOneRepMax = (weightKg: number, reps: number) => (reps === 1 ? weightKg : weightKg * (1 + reps / 30))

const timeOf = (date: string) => new Date(date).getTime()
const isoOf = (date: string) => new Date(date).toISOString()
// Nutrition and body weight days are UTC dates (YYYY-MM-DD), as the app stores them.
const dayOf = (date: string) => (/^\d{4}-\d{2}-\d{2}$/.test(date) ? `${date}T00:00:00.000Z` : isoOf(date))
const isValidDate = (date: unknown): date is string => typeof date === 'string' && Number.isFinite(timeOf(date))

const MUSCLE_CATEGORY = new Map<MuscleGroup, string>(
  Object.entries(MUSCLE_CATEGORIES).flatMap(([category, muscles]) => muscles.map((m) => [m, category] as const)),
)

function sortedSessions(data: TrainingData): Session[] {
  return data.sessions.filter((s) => isValidDate(s.date)).sort((a, b) => timeOf(a.date) - timeOf(b.date))
}

function sessionTotals(session: Session) {
  let volume = 0
  let sets = 0
  let reps = 0
  for (const entry of session.entries ?? []) {
    for (const set of workingSets(entry.sets)) {
      volume += setVolume(set)
      sets++
      reps += set.reps
    }
  }
  return { volume, sets, reps }
}

// Monday 00:00 UTC of the week a moment falls in.
function weekStart(ms: number): number {
  const day = new Date(ms)
  const midnight = Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate())
  return midnight - ((day.getUTCDay() + 6) % 7) * DAY_MS
}

export interface SessionRow {
  time: string
  label: string
  durationMinutes: number
  volumeKg: number
  sets: number
  reps: number
  exercises: number
}

export function sessionRows(data: TrainingData): SessionRow[] {
  return sortedSessions(data).map((session) => {
    const { volume, sets, reps } = sessionTotals(session)
    return {
      time: isoOf(session.date),
      label: session.label ?? '',
      durationMinutes: Math.round((session.durationSeconds ?? 0) / 60),
      volumeKg: round1(volume),
      sets,
      reps,
      exercises: (session.entries ?? []).length,
    }
  })
}

export interface WeekRow {
  week: string
  sessions: number
  volumeKg: number
  sets: number
}

/** One row per week from the first session up to now, so weeks without training show as zero. */
export function weekRows(data: TrainingData, now: Date): WeekRow[] {
  const sessions = sortedSessions(data)
  if (sessions.length === 0) return []
  const totals = new Map<number, { sessions: number; volume: number; sets: number }>()
  const first = weekStart(timeOf(sessions[0].date))
  const last = Math.max(weekStart(now.getTime()), weekStart(timeOf(sessions[sessions.length - 1].date)))
  for (let week = first; week <= last; week += WEEK_MS) totals.set(week, { sessions: 0, volume: 0, sets: 0 })
  for (const session of sessions) {
    const week = totals.get(weekStart(timeOf(session.date)))
    if (!week) continue
    const { volume, sets } = sessionTotals(session)
    week.sessions++
    week.volume += volume
    week.sets += sets
  }
  return [...totals].map(([week, t]) => ({
    week: new Date(week).toISOString(),
    sessions: t.sessions,
    volumeKg: round1(t.volume),
    sets: t.sets,
  }))
}

export interface ExerciseRow {
  time: string
  exercise: string
  topWeightKg: number
  e1rmKg: number
  volumeKg: number
  sets: number
}

/** Per session and exercise: heaviest working set, best estimated 1RM and volume. */
export function exerciseRows(data: TrainingData, exerciseName?: string): ExerciseRow[] {
  const names = new Map(data.exercises.map((e) => [e.id, e.name]))
  const rows: ExerciseRow[] = []
  for (const session of sortedSessions(data)) {
    for (const entry of session.entries ?? []) {
      const name = names.get(entry.exerciseId)
      const sets = workingSets(entry.sets)
      if (!name || (exerciseName !== undefined && name !== exerciseName) || sets.length === 0) continue
      rows.push({
        time: isoOf(session.date),
        exercise: name,
        topWeightKg: round1(Math.max(...sets.map((s) => toKg(s.weight, s.unit)))),
        e1rmKg: round1(Math.max(...sets.map((s) => estimateOneRepMax(toKg(s.weight, s.unit), s.reps)))),
        volumeKg: round1(sets.reduce((sum, s) => sum + setVolume(s), 0)),
        sets: sets.length,
      })
    }
  }
  return rows
}

export interface ExerciseStats {
  exercise: string
  sessions: number
  prWeightKg?: number
  prReps?: number
  e1rmKg?: number
  lastTime?: string
}

interface ExerciseTally {
  sessions: number
  last: number
  pr?: { weight: number; reps: number }
  e1rm?: number
}

/**
 * PR (heaviest working set, more reps breaks a tie), best estimated 1RM, sessions and last
 * time per exercise. Like the app, the PR ignores sessions up to a progress reset. Exercises
 * that share a name are counted together, since the name is what the dashboard shows.
 */
export function exerciseStats(data: TrainingData): ExerciseStats[] {
  const exercises = new Map(data.exercises.map((e) => [e.id, e]))
  const tallies = new Map<string, ExerciseTally>()
  for (const session of sortedSessions(data)) {
    const time = timeOf(session.date)
    for (const entry of session.entries ?? []) {
      const exercise = exercises.get(entry.exerciseId)
      if (!exercise) continue
      const tally = tallies.get(exercise.name) ?? { sessions: 0, last: 0 }
      tallies.set(exercise.name, tally)
      tally.sessions++
      tally.last = Math.max(tally.last, time)
      if (exercise.progressResetAt && time <= timeOf(exercise.progressResetAt)) continue
      for (const set of workingSets(entry.sets)) {
        const weight = toKg(set.weight, set.unit)
        if (!tally.pr || weight > tally.pr.weight || (weight === tally.pr.weight && set.reps > tally.pr.reps)) {
          tally.pr = { weight, reps: set.reps }
        }
        tally.e1rm = Math.max(tally.e1rm ?? 0, estimateOneRepMax(weight, set.reps))
      }
    }
  }
  return [...tallies]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([exercise, t]) => ({
      exercise,
      sessions: t.sessions,
      ...(t.pr && { prWeightKg: round1(t.pr.weight), prReps: t.pr.reps }),
      ...(t.e1rm !== undefined && { e1rmKg: round1(t.e1rm) }),
      lastTime: new Date(t.last).toISOString(),
    }))
}

export interface BodyweightRow {
  time: string
  weightKg: number
}

export function bodyweightRows(data: TrainingData): BodyweightRow[] {
  return data.weight
    .filter((w) => isValidDate(w.date) && Number.isFinite(w.weight))
    .map((w) => ({ time: dayOf(w.date), weightKg: round1(toKg(w.weight, w.unit)) }))
    .sort((a, b) => a.time.localeCompare(b.time))
}

export interface NutritionRow {
  time: string
  calories: number
  protein: number
  carbs: number
  fat: number
  waterMl: number
}

/** Food and water added up per day. */
export function nutritionRows(data: TrainingData): NutritionRow[] {
  const days = new Map<string, NutritionRow>()
  const day = (date: string) => {
    const time = dayOf(date)
    const row = days.get(time) ?? { time, calories: 0, protein: 0, carbs: 0, fat: 0, waterMl: 0 }
    days.set(time, row)
    return row
  }
  for (const food of data.food.filter((f) => isValidDate(f.date))) {
    const row = day(food.date)
    row.calories += food.calories || 0
    row.protein += food.protein || 0
    row.carbs += food.carbs || 0
    row.fat += food.fat || 0
  }
  for (const water of data.water.filter((w) => isValidDate(w.date))) day(water.date).waterMl += water.amountMl || 0
  return [...days.values()]
    .sort((a, b) => a.time.localeCompare(b.time))
    .map((row) => ({
      ...row,
      calories: round1(row.calories),
      protein: round1(row.protein),
      carbs: round1(row.carbs),
      fat: round1(row.fat),
      waterMl: round1(row.waterMl),
    }))
}

export interface Summary {
  sessions: number
  lastSessionTime?: string
  sessions7d: number
  sessions30d: number
  volume7dKg: number
  volume30dKg: number
  sets7d: number
  /** Working sets per muscle group in the last 7 days; every primary muscle group of the exercise counts the set. */
  muscleSets7d: Record<string, number>
  /** Weeks in a row with at least one session, from this week, or from last week while this week has none yet. */
  streakWeeks: number
  bodyweightKg?: number
  today: { calories: number; protein: number; waterMl: number }
  goal?: { calories: number; protein: number; waterMl: number }
}

export function summarize(data: TrainingData, now: Date): Summary {
  const sessions = sortedSessions(data)
  const nowMs = now.getTime()
  const exercises = new Map(data.exercises.map((e) => [e.id, e]))
  let sessions7d = 0
  let sessions30d = 0
  let volume7d = 0
  let volume30d = 0
  let sets7d = 0
  const muscleSets7d: Record<string, number> = {}
  const weeks = new Set<number>()

  for (const session of sessions) {
    const time = timeOf(session.date)
    weeks.add(weekStart(time))
    const age = nowMs - time
    if (age > 30 * DAY_MS) continue
    const { volume, sets } = sessionTotals(session)
    sessions30d++
    volume30d += volume
    if (age > 7 * DAY_MS) continue
    sessions7d++
    volume7d += volume
    sets7d += sets
    for (const entry of session.entries ?? []) {
      const categories = new Set(
        (exercises.get(entry.exerciseId)?.primaryMuscles ?? []).flatMap((m) => MUSCLE_CATEGORY.get(m) ?? []),
      )
      const count = workingSets(entry.sets).length
      for (const category of categories) muscleSets7d[category] = (muscleSets7d[category] ?? 0) + count
    }
  }

  let week = weekStart(nowMs)
  if (!weeks.has(week)) week -= WEEK_MS
  let streakWeeks = 0
  for (; weeks.has(week); week -= WEEK_MS) streakWeeks++

  const today = now.toISOString().slice(0, 10)
  const todayRow = nutritionRows(data).find((r) => r.time.startsWith(today))
  const bodyweight = bodyweightRows(data).at(-1)
  const last = sessions.at(-1)

  return {
    sessions: sessions.length,
    ...(last && { lastSessionTime: isoOf(last.date) }),
    sessions7d,
    sessions30d,
    volume7dKg: round1(volume7d),
    volume30dKg: round1(volume30d),
    sets7d,
    muscleSets7d,
    streakWeeks,
    ...(bodyweight && { bodyweightKg: bodyweight.weightKg }),
    today: { calories: todayRow?.calories ?? 0, protein: todayRow?.protein ?? 0, waterMl: todayRow?.waterMl ?? 0 },
    ...(data.goal && {
      goal: {
        calories: data.goal.dailyCalories,
        protein: data.goal.dailyProtein,
        waterMl: data.goal.dailyWaterMl,
      },
    }),
  }
}
