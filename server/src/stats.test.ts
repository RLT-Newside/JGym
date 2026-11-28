import { describe, expect, it } from 'vitest'
import type { Exercise, Session } from '../../src/types/index.ts'
import type { TrainingData } from './data.ts'
import {
  bodyweightRows,
  exerciseRows,
  exerciseStats,
  nutritionRows,
  sessionRows,
  summarize,
  weekRows,
} from './stats.ts'

const exercise = (id: string, name: string, extra: Partial<Exercise> = {}): Exercise => ({
  id,
  name,
  muscleGroups: [],
  primaryMuscles: [],
  secondaryMuscles: [],
  notes: '',
  createdAt: '2026-01-01T00:00:00.000Z',
  ...extra,
})

const bench = exercise('bench', 'Bench Press', { primaryMuscles: ['Mid Chest', 'Triceps Long Head'] })
const row = exercise('row', 'One-Arm Row', { primaryMuscles: ['Upper Lats'], unilateral: true })

const data = (sessions: Session[], extra: Partial<TrainingData> = {}): TrainingData => ({
  exercises: [bench, row],
  sessions,
  weight: [],
  food: [],
  water: [],
  ...extra,
})

// Tuesday of the week starting Monday 2026-11-23.
const push: Session = {
  id: 's2',
  date: '2026-11-24T17:00:00.000Z',
  label: 'Push',
  durationSeconds: 3600,
  entries: [
    {
      exerciseId: 'bench',
      sets: [
        { reps: 10, weight: 40, unit: 'kg', type: 'warmup', done: true },
        { reps: 8, weight: 80, unit: 'kg', done: true, spotReps: 2 },
        { reps: 6, weight: 85, unit: 'kg', done: true },
      ],
    },
  ],
}

// Tuesday of the week starting Monday 2026-11-09.
const pull: Session = {
  id: 's1',
  date: '2026-11-10T17:00:00.000Z',
  label: 'Pull',
  entries: [
    {
      exerciseId: 'row',
      sets: [
        { reps: 10, weight: 30, unit: 'kg', side: 'left' },
        { reps: 9, weight: 30, unit: 'kg', side: 'right' },
      ],
    },
  ],
}

const now = new Date('2026-11-28T12:00:00.000Z')

describe('sessionRows', () => {
  it('counts working sets and own reps only, without warmups or spot reps', () => {
    expect(sessionRows(data([push]))).toEqual([
      {
        time: '2026-11-24T17:00:00.000Z',
        label: 'Push',
        durationMinutes: 60,
        volumeKg: 1150,
        sets: 2,
        reps: 14,
        exercises: 1,
      },
    ])
  })

  it('converts sets logged in lbs to kg', () => {
    const lbs: Session = { ...push, entries: [{ exerciseId: 'bench', sets: [{ reps: 5, weight: 100, unit: 'lbs' }] }] }
    expect(sessionRows(data([lbs]))[0].volumeKg).toBe(226.8)
  })

  it('lists sessions oldest first and counts both sides of a unilateral exercise', () => {
    const rows = sessionRows(data([push, pull]))
    expect(rows.map((r) => r.label)).toEqual(['Pull', 'Push'])
    expect(rows[0]).toMatchObject({ sets: 2, reps: 19, volumeKg: 570 })
  })
})

describe('weekRows', () => {
  it('gives every week from the first session to now, starting Monday, including empty weeks', () => {
    expect(weekRows(data([push, pull]), now)).toEqual([
      { week: '2026-11-09T00:00:00.000Z', sessions: 1, volumeKg: 570, sets: 2 },
      { week: '2026-11-16T00:00:00.000Z', sessions: 0, volumeKg: 0, sets: 0 },
      { week: '2026-11-23T00:00:00.000Z', sessions: 1, volumeKg: 1150, sets: 2 },
    ])
  })

  it('is empty without sessions', () => {
    expect(weekRows(data([]), now)).toEqual([])
  })
})

describe('exerciseRows', () => {
  it('gives the heaviest set, best estimated 1RM and volume of an exercise per session', () => {
    expect(exerciseRows(data([push, pull]), 'Bench Press')).toEqual([
      {
        time: '2026-11-24T17:00:00.000Z',
        exercise: 'Bench Press',
        topWeightKg: 85,
        e1rmKg: 102,
        volumeKg: 1150,
        sets: 2,
      },
    ])
  })

  it('lists all exercises when no name is given', () => {
    expect(exerciseRows(data([push, pull])).map((r) => r.exercise)).toEqual(['One-Arm Row', 'Bench Press'])
  })
})

describe('exerciseStats', () => {
  it('gives the PR, best estimated 1RM, session count and last time per exercise', () => {
    expect(exerciseStats(data([push, pull]))).toEqual([
      {
        exercise: 'Bench Press',
        sessions: 1,
        prWeightKg: 85,
        prReps: 6,
        e1rmKg: 102,
        lastTime: '2026-11-24T17:00:00.000Z',
      },
      {
        exercise: 'One-Arm Row',
        sessions: 1,
        prWeightKg: 30,
        prReps: 10,
        e1rmKg: 40,
        lastTime: '2026-11-10T17:00:00.000Z',
      },
    ])
  })

  it('ignores sessions before a progress reset for the PR, as the app does', () => {
    const reset = { ...bench, progressResetAt: '2026-11-25T00:00:00.000Z' }
    const [stats] = exerciseStats({ ...data([push]), exercises: [reset] })

    expect(stats).toEqual({ exercise: 'Bench Press', sessions: 1, lastTime: '2026-11-24T17:00:00.000Z' })
  })
})

describe('bodyweightRows', () => {
  it('lists body weight in kg, oldest first', () => {
    const rows = bodyweightRows(
      data([], {
        weight: [
          { id: 'w2', weight: 180, unit: 'lbs', date: '2026-11-20', createdAt: '' },
          { id: 'w1', weight: 82, unit: 'kg', date: '2026-11-13', createdAt: '' },
        ],
      }),
    )

    expect(rows).toEqual([
      { time: '2026-11-13T00:00:00.000Z', weightKg: 82 },
      { time: '2026-11-20T00:00:00.000Z', weightKg: 81.6 },
    ])
  })
})

describe('nutritionRows', () => {
  it('adds up food and water per day', () => {
    const food = (id: string, date: string, calories: number, protein: number) => ({
      id,
      name: id,
      calories,
      protein,
      carbs: 10,
      fat: 5,
      mealType: 'lunch' as const,
      date,
      createdAt: '',
    })
    const rows = nutritionRows(
      data([], {
        food: [food('a', '2026-11-27', 600, 40), food('b', '2026-11-27', 400, 30), food('c', '2026-11-26', 900, 50)],
        water: [{ id: 'w', amountMl: 500, date: '2026-11-25', createdAt: '' }],
      }),
    )

    expect(rows).toEqual([
      { time: '2026-11-25T00:00:00.000Z', calories: 0, protein: 0, carbs: 0, fat: 0, waterMl: 500 },
      { time: '2026-11-26T00:00:00.000Z', calories: 900, protein: 50, carbs: 10, fat: 5, waterMl: 0 },
      { time: '2026-11-27T00:00:00.000Z', calories: 1000, protein: 70, carbs: 20, fat: 10, waterMl: 0 },
    ])
  })
})

describe('summarize', () => {
  it('gives totals of the last 7 and 30 days and sets per muscle group this week', () => {
    const summary = summarize(data([push, pull]), now)

    expect(summary).toMatchObject({
      sessions: 2,
      lastSessionTime: '2026-11-24T17:00:00.000Z',
      sessions7d: 1,
      sessions30d: 2,
      volume7dKg: 1150,
      volume30dKg: 1720,
      sets7d: 2,
    })
    expect(summary.muscleSets7d).toEqual({ Chest: 2, Triceps: 2 })
  })

  it('counts the weeks in a row with training, from last week when this week has none yet', () => {
    const lastWeek = { ...pull, id: 's3', date: '2026-11-17T17:00:00.000Z' }

    expect(summarize(data([push, lastWeek, pull]), now).streakWeeks).toBe(3)
    expect(summarize(data([lastWeek, pull]), now).streakWeeks).toBe(2)
    expect(summarize(data([pull]), now).streakWeeks).toBe(0)
  })

  it('gives the latest body weight and what was eaten and drunk today against the goal', () => {
    const summary = summarize(
      data([], {
        weight: [
          { id: 'w1', weight: 82, unit: 'kg', date: '2026-11-13', createdAt: '' },
          { id: 'w2', weight: 81.2, unit: 'kg', date: '2026-11-27', createdAt: '' },
        ],
        food: [
          {
            id: 'f',
            name: 'Oats',
            calories: 450,
            protein: 20,
            carbs: 60,
            fat: 9,
            mealType: 'breakfast',
            date: '2026-11-28',
            createdAt: '',
          },
        ],
        water: [{ id: 'w', amountMl: 750, date: '2026-11-28', createdAt: '' }],
        goal: {
          dailyCalories: 2500,
          dailyProtein: 160,
          dailyCarbs: 280,
          dailyFat: 80,
          dailyWaterMl: 3000,
          goalType: 'bulk',
          eatBackPerc: 50,
        },
      }),
      now,
    )

    expect(summary).toMatchObject({
      bodyweightKg: 81.2,
      today: { calories: 450, protein: 20, waterMl: 750 },
      goal: { calories: 2500, protein: 160, waterMl: 3000 },
    })
  })
})
