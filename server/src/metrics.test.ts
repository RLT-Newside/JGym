import { describe, expect, it } from 'vitest'
import type { TrainingData } from './data.ts'
import { buildMetricFamilies, renderMetrics } from './metrics.ts'

const training: TrainingData = {
  exercises: [
    {
      id: 'bench',
      name: 'Bench Press',
      muscleGroups: [],
      primaryMuscles: ['Mid Chest'],
      secondaryMuscles: [],
      notes: '',
      createdAt: '',
    },
  ],
  sessions: [
    {
      id: 's1',
      date: '2026-11-24T17:00:00.000Z',
      label: 'Push',
      entries: [{ exerciseId: 'bench', sets: [{ reps: 6, weight: 85, unit: 'kg', done: true }] }],
    },
  ],
  weight: [{ id: 'w', weight: 81.2, unit: 'kg', date: '2026-11-27', createdAt: '' }],
  food: [],
  water: [],
  goal: {
    dailyCalories: 2500,
    dailyProtein: 160,
    dailyCarbs: 280,
    dailyFat: 80,
    dailyWaterMl: 3000,
    goalType: 'bulk',
    eatBackPerc: 50,
  },
}

describe('buildMetricFamilies', () => {
  const lines = renderMetrics(
    buildMetricFamilies(training, new Date('2026-11-28T12:00:00.000Z'), new Date('2026-11-28T10:41:36.000Z')),
  )
    .split('\n')
    .filter((line) => line && !line.startsWith('#'))

  it('exposes totals, recent windows and the training streak', () => {
    expect(lines).toEqual(
      expect.arrayContaining([
        'jgym_last_sync_timestamp_seconds 1795862496',
        'jgym_sessions 1',
        'jgym_last_session_timestamp_seconds 1795539600',
        'jgym_sessions_recent{window="7d"} 1',
        'jgym_sessions_recent{window="30d"} 1',
        'jgym_volume_recent_kg{window="7d"} 510',
        'jgym_sets_recent{window="7d"} 1',
        'jgym_muscle_sets_recent{window="7d",muscle="Chest"} 1',
        'jgym_streak_weeks 1',
      ]),
    )
  })

  it('exposes PR, estimated 1RM and sessions per exercise', () => {
    expect(lines).toEqual(
      expect.arrayContaining([
        'jgym_exercise_sessions{exercise="Bench Press"} 1',
        'jgym_exercise_pr_weight_kg{exercise="Bench Press"} 85',
        'jgym_exercise_pr_reps{exercise="Bench Press"} 6',
        'jgym_exercise_e1rm_kg{exercise="Bench Press"} 102',
        'jgym_exercise_last_timestamp_seconds{exercise="Bench Press"} 1795539600',
      ]),
    )
  })

  it('exposes body weight and today against the nutrition goal', () => {
    expect(lines).toEqual(
      expect.arrayContaining([
        'jgym_bodyweight_kg 81.2',
        'jgym_today_calories_kcal 0',
        'jgym_goal_calories_kcal 2500',
        'jgym_goal_protein_grams 160',
        'jgym_goal_water_ml 3000',
      ]),
    )
  })

  it('leaves out what there is no data for yet', () => {
    const empty = renderMetrics(
      buildMetricFamilies({ ...training, sessions: [], weight: [], goal: undefined }, new Date()),
    )

    expect(empty).not.toMatch(/^jgym_(last_sync|last_session|bodyweight|goal)_\w+ /m)
    expect(empty).toMatch(/^jgym_sessions 0$/m)
  })
})

describe('renderMetrics', () => {
  it('writes help, type and one line per sample', () => {
    const text = renderMetrics([{ name: 'jgym_sessions', help: 'Logged training sessions.', samples: [{ value: 12 }] }])

    expect(text).toBe('# HELP jgym_sessions Logged training sessions.\n# TYPE jgym_sessions gauge\njgym_sessions 12\n')
  })

  it('writes labels and escapes quotes, backslashes and line breaks in their values', () => {
    const text = renderMetrics([
      {
        name: 'jgym_exercise_pr_weight_kg',
        help: 'Heaviest working set.',
        samples: [{ labels: { exercise: 'Curl "21s" \\ drop\nset' }, value: 30 }],
      },
    ])

    expect(text).toContain('jgym_exercise_pr_weight_kg{exercise="Curl \\"21s\\" \\\\ drop\\nset"} 30\n')
  })

  it('leaves out samples that are not finite numbers', () => {
    const text = renderMetrics([
      { name: 'jgym_bodyweight_kg', help: 'Latest body weight.', samples: [{ value: Number.NaN }, { value: 81.5 }] },
    ])

    expect(text.trim().split('\n').slice(2)).toEqual(['jgym_bodyweight_kg 81.5'])
  })
})
