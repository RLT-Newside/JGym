import { describe, expect, it } from 'vitest'
import { isSnapshot, readTrainingData } from './data.ts'

describe('isSnapshot', () => {
  it('accepts a JGym backup object', () => {
    expect(isSnapshot({ gym_sessions: [], gym_theme: 'coral' })).toBe(true)
  })

  it('rejects arrays, null and objects without JGym data', () => {
    expect(isSnapshot([])).toBe(false)
    expect(isSnapshot(null)).toBe(false)
    expect(isSnapshot({ sessions: [] })).toBe(false)
  })
})

describe('readTrainingData', () => {
  it('reads the data sections of a backup', () => {
    const data = readTrainingData({
      gym_sessions: [{ id: 's1', date: '2026-11-24T17:00:00.000Z', label: '', entries: [] }],
      gym_weight: [{ id: 'w1', weight: 81, unit: 'kg', date: '2026-11-24', createdAt: '' }],
      gym_nutrition_goal: { dailyCalories: 2500 },
    })

    expect(data.sessions).toHaveLength(1)
    expect(data.weight).toHaveLength(1)
    expect(data.goal?.dailyCalories).toBe(2500)
    expect(data.exercises).toEqual([])
    expect(data.food).toEqual([])
  })

  it('treats a malformed section as empty', () => {
    expect(readTrainingData({ gym_sessions: 'oops', gym_food: { a: 1 } }).sessions).toEqual([])
  })

  it('brings exercises saved by old app versions to the current muscle list', () => {
    const data = readTrainingData({
      gym_exercises: [{ id: 'e1', name: 'Bench Press', muscleGroups: ['Chest'], notes: '', createdAt: '' }],
    })

    expect(data.exercises[0].primaryMuscles).toEqual(['Mid Chest'])
  })
})
