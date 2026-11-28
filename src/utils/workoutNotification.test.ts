import { describe, expect, it } from 'vitest'
import type { Exercise, Session, SessionExerciseEntry } from '../types'
import { buildWorkoutNotification } from './workoutNotification'

const exercise = (id: string, name: string, extra: Partial<Exercise> = {}): Exercise => ({
  id,
  name,
  muscleGroups: [],
  primaryMuscles: [],
  secondaryMuscles: [],
  notes: '',
  createdAt: '2026-01-01',
  ...extra,
})

const bench = exercise('bench', 'Bench Press')
const squat = exercise('squat', 'Squat')
const row = exercise('row', 'One-Arm Row', { unilateral: true })

const past = (date: string, entries: SessionExerciseEntry[]): Session => ({ id: date, date, label: '', entries })

const history: Session[] = [
  past('2026-11-01T10:00:00.000Z', [{ exerciseId: 'bench', sets: [{ reps: 10, weight: 85, unit: 'kg' }] }]),
  past('2026-11-20T10:00:00.000Z', [
    {
      exerciseId: 'bench',
      sets: [
        { reps: 10, weight: 40, unit: 'kg', type: 'warmup' },
        { reps: 8, weight: 80, unit: 'kg' },
        { reps: 7, weight: 80, unit: 'kg', spotReps: 2 },
        { reps: 6, weight: 80, unit: 'kg' },
      ],
    },
    {
      exerciseId: 'row',
      sets: [
        { reps: 8, weight: 22, unit: 'kg', side: 'left' },
        { reps: 7, weight: 22, unit: 'kg', side: 'right' },
      ],
    },
  ]),
]

describe('buildWorkoutNotification', () => {
  it('shows the next set with its weight from last time and the PR', () => {
    const entries: SessionExerciseEntry[] = [
      {
        exerciseId: 'bench',
        sets: [
          { reps: 8, weight: 80, unit: 'kg', done: true },
          { reps: 0, weight: 0, unit: 'kg' },
          { reps: 0, weight: 0, unit: 'kg' },
        ],
      },
    ]
    expect(buildWorkoutNotification(entries, [bench], history, 'Push')).toEqual({
      title: 'Bench Press',
      text: 'Set 2/3 · Last 7+2×80kg · PR 10×85kg',
      chip: '80kg',
      done: 1,
      total: 3,
    })
  })

  it('matches a warmup with the warmup from last time', () => {
    const entries: SessionExerciseEntry[] = [
      {
        exerciseId: 'bench',
        sets: [
          { reps: 0, weight: 0, unit: 'kg', type: 'warmup' },
          { reps: 0, weight: 0, unit: 'kg' },
        ],
      },
    ]
    const { text } = buildWorkoutNotification(entries, [bench], history, '')
    expect(text).toBe('Warmup · Last 10×40kg · PR 10×85kg')
  })

  it('matches working sets past the warmups even when this session has none', () => {
    const entries: SessionExerciseEntry[] = [{ exerciseId: 'bench', sets: [{ reps: 0, weight: 0, unit: 'kg' }] }]
    const { text } = buildWorkoutNotification(entries, [bench], history, '')
    expect(text).toBe('Set 1/1 · Last 8×80kg · PR 10×85kg')
  })

  it('names the side of the next set of a unilateral exercise and compares it with the same side', () => {
    const entries: SessionExerciseEntry[] = [
      {
        exerciseId: 'row',
        sets: [
          { reps: 8, weight: 22, unit: 'kg', side: 'left', done: true },
          { reps: 0, weight: 0, unit: 'kg', side: 'right' },
        ],
      },
    ]
    const content = buildWorkoutNotification(entries, [row], history, '')
    expect(content.title).toBe('One-Arm Row')
    expect(content.text).toBe('Set 1/1 R · Last 7×22kg · PR 8×22kg')
  })

  it('skips finished and fully logged exercises', () => {
    const entries: SessionExerciseEntry[] = [
      { exerciseId: 'row', finished: true, sets: [{ reps: 8, weight: 22, unit: 'kg', side: 'left' }] },
      { exerciseId: 'bench', sets: [{ reps: 8, weight: 80, unit: 'kg', done: true }] },
      { exerciseId: 'squat', sets: [{ reps: 0, weight: 0, unit: 'kg' }] },
    ]
    const content = buildWorkoutNotification(entries, [row, bench, squat], history, '')
    expect(content.title).toBe('Squat')
    expect(content.done).toBe(2)
    expect(content.total).toBe(3)
  })

  it('says so when the exercise was never trained before', () => {
    const entries: SessionExerciseEntry[] = [{ exerciseId: 'squat', sets: [{ reps: 0, weight: 0, unit: 'kg' }] }]
    expect(buildWorkoutNotification(entries, [squat], history, '')).toEqual({
      title: 'Squat',
      text: 'Set 1/1 · No history yet',
      chip: undefined,
      done: 0,
      total: 1,
    })
  })

  it('ignores sessions before a progress reset', () => {
    const reset = exercise('bench', 'Bench Press', { progressResetAt: '2026-11-25T00:00:00.000Z' })
    const entries: SessionExerciseEntry[] = [{ exerciseId: 'bench', sets: [{ reps: 0, weight: 0, unit: 'kg' }] }]
    expect(buildWorkoutNotification(entries, [reset], history, '').text).toBe('Set 1/1 · No history yet')
  })

  it('drops the unit from the status bar chip when it would not fit', () => {
    const heavy = [
      past('2026-11-20T10:00:00.000Z', [{ exerciseId: 'squat', sets: [{ reps: 5, weight: 102.5, unit: 'kg' }] }]),
    ]
    const entries: SessionExerciseEntry[] = [{ exerciseId: 'squat', sets: [{ reps: 0, weight: 0, unit: 'kg' }] }]
    expect(buildWorkoutNotification(entries, [squat], heavy, '').chip).toBe('102.5')
  })

  it('shows no chip for a bodyweight set', () => {
    const bodyweight = [
      past('2026-11-20T10:00:00.000Z', [{ exerciseId: 'squat', sets: [{ reps: 20, weight: 0, unit: 'kg' }] }]),
    ]
    const entries: SessionExerciseEntry[] = [{ exerciseId: 'squat', sets: [{ reps: 0, weight: 0, unit: 'kg' }] }]
    expect(buildWorkoutNotification(entries, [squat], bodyweight, '').chip).toBeUndefined()
  })

  it('reports a finished workout under the session label', () => {
    const entries: SessionExerciseEntry[] = [
      { exerciseId: 'bench', sets: [{ reps: 8, weight: 80, unit: 'kg', done: true }] },
    ]
    expect(buildWorkoutNotification(entries, [bench], history, 'Push')).toEqual({
      title: 'Push',
      text: 'All sets logged',
      chip: undefined,
      done: 1,
      total: 1,
    })
  })

  it('falls back to a generic title for an empty unnamed session', () => {
    expect(buildWorkoutNotification([], [], [], '')).toEqual({
      title: 'Training Session',
      text: 'No exercises yet',
      chip: undefined,
      done: 0,
      total: 0,
    })
  })
})
