// Copyright (C) 2024-2026 Justin Marty (RLT-Newside). Licensed under GPL-3.0.
import type { TrainingData } from './data.ts'
import { exerciseStats, summarize } from './stats.ts'

/** One value of a metric, with its labels. */
export interface Sample {
  labels?: Record<string, string>
  value: number
}

/** All samples of one metric. Every JGym metric is a gauge: it is derived from the data, which can also shrink. */
export interface MetricFamily {
  name: string
  help: string
  samples: Sample[]
}

const escapeHelp = (text: string) => text.replace(/\\/g, '\\\\').replace(/\n/g, '\\n')
const escapeLabel = (value: string) => escapeHelp(value).replace(/"/g, '\\"')

function labelSet(labels: Record<string, string> = {}): string {
  const pairs = Object.entries(labels).map(([key, value]) => `${key}="${escapeLabel(value)}"`)
  return pairs.length > 0 ? `{${pairs.join(',')}}` : ''
}

const seconds = (iso: string) => Math.floor(new Date(iso).getTime() / 1000)
const gauge = (name: string, help: string, value: number | undefined): MetricFamily => ({
  name,
  help,
  samples: value === undefined ? [] : [{ value }],
})

/**
 * Current values for Prometheus: totals, the last 7 and 30 days, PRs per exercise, body weight and
 * today's nutrition. The history with real dates comes from the JSON API instead, because
 * Prometheus would file a workout under the time it was scraped.
 */
export function buildMetricFamilies(data: TrainingData, now: Date, syncedAt?: Date): MetricFamily[] {
  const summary = summarize(data, now)
  const exercises = exerciseStats(data)
  const perExercise = (name: string, help: string, value: (e: (typeof exercises)[number]) => number | undefined) => ({
    name,
    help,
    samples: exercises.flatMap((e) => {
      const v = value(e)
      return v === undefined ? [] : [{ labels: { exercise: e.exercise }, value: v }]
    }),
  })

  return [
    gauge(
      'jgym_last_sync_timestamp_seconds',
      'When the app last sent its data.',
      syncedAt && Math.floor(syncedAt.getTime() / 1000),
    ),
    gauge('jgym_sessions', 'Training sessions logged.', summary.sessions),
    gauge(
      'jgym_last_session_timestamp_seconds',
      'Start of the latest training session.',
      summary.lastSessionTime ? seconds(summary.lastSessionTime) : undefined,
    ),
    {
      name: 'jgym_sessions_recent',
      help: 'Training sessions in the last 7 or 30 days.',
      samples: [
        { labels: { window: '7d' }, value: summary.sessions7d },
        { labels: { window: '30d' }, value: summary.sessions30d },
      ],
    },
    {
      name: 'jgym_volume_recent_kg',
      help: 'Weight times own reps of working sets in the last 7 or 30 days.',
      samples: [
        { labels: { window: '7d' }, value: summary.volume7dKg },
        { labels: { window: '30d' }, value: summary.volume30dKg },
      ],
    },
    {
      name: 'jgym_sets_recent',
      help: 'Working sets in the last 7 days.',
      samples: [{ labels: { window: '7d' }, value: summary.sets7d }],
    },
    {
      name: 'jgym_muscle_sets_recent',
      help: 'Working sets per primary muscle group in the last 7 days.',
      samples: Object.entries(summary.muscleSets7d).map(([muscle, value]) => ({
        labels: { window: '7d', muscle },
        value,
      })),
    },
    gauge('jgym_streak_weeks', 'Weeks in a row with at least one training session.', summary.streakWeeks),
    perExercise('jgym_exercise_sessions', 'Sessions an exercise was trained in.', (e) => e.sessions),
    perExercise('jgym_exercise_pr_weight_kg', 'Heaviest working set of an exercise.', (e) => e.prWeightKg),
    perExercise('jgym_exercise_pr_reps', 'Reps of the heaviest working set.', (e) => e.prReps),
    perExercise('jgym_exercise_e1rm_kg', 'Best estimated one-rep max (Epley).', (e) => e.e1rmKg),
    perExercise('jgym_exercise_last_timestamp_seconds', 'Last session an exercise was trained in.', (e) =>
      e.lastTime ? seconds(e.lastTime) : undefined,
    ),
    gauge('jgym_bodyweight_kg', 'Latest body weight.', summary.bodyweightKg),
    gauge('jgym_today_calories_kcal', 'Calories eaten today (UTC day, as in the app).', summary.today.calories),
    gauge('jgym_today_protein_grams', 'Protein eaten today.', summary.today.protein),
    gauge('jgym_today_water_ml', 'Water drunk today.', summary.today.waterMl),
    gauge('jgym_goal_calories_kcal', 'Daily calorie goal.', summary.goal?.calories),
    gauge('jgym_goal_protein_grams', 'Daily protein goal.', summary.goal?.protein),
    gauge('jgym_goal_water_ml', 'Daily water goal.', summary.goal?.waterMl),
  ]
}

/** Renders metric families in the Prometheus text exposition format. */
export function renderMetrics(families: MetricFamily[]): string {
  return families
    .map((family) => {
      const lines = [`# HELP ${family.name} ${escapeHelp(family.help)}`, `# TYPE ${family.name} gauge`]
      for (const sample of family.samples) {
        if (Number.isFinite(sample.value)) lines.push(`${family.name}${labelSet(sample.labels)} ${sample.value}`)
      }
      return `${lines.join('\n')}\n`
    })
    .join('')
}
