import { describe, expect, it } from 'vitest'
import type { SetEntry } from '../types'
import { addSet, expandForSides, matchSides, setNumbers } from './sets'

const blank: SetEntry = { reps: 0, weight: 0, unit: 'kg' }

describe('expandForSides', () => {
  it('keeps a single set for a bilateral exercise', () => {
    expect(expandForSides({}, blank)).toEqual([{ reps: 0, weight: 0, unit: 'kg' }])
  })

  it('turns one set into a left/right pair for a unilateral exercise', () => {
    expect(expandForSides({ unilateral: true }, { ...blank, type: 'warmup' })).toEqual([
      { reps: 0, weight: 0, unit: 'kg', type: 'warmup', side: 'left' },
      { reps: 0, weight: 0, unit: 'kg', type: 'warmup', side: 'right' },
    ])
  })
})

describe('setNumbers', () => {
  it('numbers bilateral sets by position, warmups included', () => {
    const sets: SetEntry[] = [{ ...blank, type: 'warmup' }, blank, blank]
    expect(setNumbers(sets)).toEqual([1, 2, 3])
  })

  it('gives both sides of a pair the same number', () => {
    const sets: SetEntry[] = [
      { ...blank, type: 'warmup', side: 'left' },
      { ...blank, type: 'warmup', side: 'right' },
      { ...blank, side: 'left' },
      { ...blank, side: 'right' },
    ]
    expect(setNumbers(sets)).toEqual([1, 1, 2, 2])
  })
})

describe('addSet', () => {
  it('copies reps, weight and type of the last set but not done or spot reps', () => {
    const sets: SetEntry[] = [{ reps: 8, weight: 80, unit: 'kg', type: 'drop', done: true, spotReps: 2 }]
    expect(addSet(sets, {})).toEqual([sets[0], { reps: 8, weight: 80, unit: 'kg', type: 'drop' }])
  })

  it('starts from an empty set when there is nothing to copy', () => {
    expect(addSet([], {})).toEqual([{ reps: 0, weight: 0, unit: 'kg' }])
  })

  it('adds a left/right pair, each copying the last set of its side', () => {
    const sets: SetEntry[] = [
      { reps: 8, weight: 20, unit: 'kg', side: 'left', done: true },
      { reps: 7, weight: 22, unit: 'kg', side: 'right', done: true },
    ]
    expect(addSet(sets, { unilateral: true })).toEqual([
      ...sets,
      { reps: 8, weight: 20, unit: 'kg', side: 'left' },
      { reps: 7, weight: 22, unit: 'kg', side: 'right' },
    ])
  })

  it('splits an unsided last set into both sides of the new pair', () => {
    const sets: SetEntry[] = [{ reps: 8, weight: 20, unit: 'kg' }]
    expect(addSet(sets, { unilateral: true })).toEqual([
      ...sets,
      { reps: 8, weight: 20, unit: 'kg', side: 'left' },
      { reps: 8, weight: 20, unit: 'kg', side: 'right' },
    ])
  })

  it('inserts a warmup in front of the first working set', () => {
    const sets: SetEntry[] = [
      { reps: 10, weight: 40, unit: 'kg', type: 'warmup' },
      { reps: 8, weight: 80, unit: 'kg' },
    ]
    expect(addSet(sets, {}, 'warmup')).toEqual([sets[0], { reps: 8, weight: 80, unit: 'kg', type: 'warmup' }, sets[1]])
  })

  it('inserts a warmup pair in front of the first working pair', () => {
    const sets: SetEntry[] = [
      { reps: 8, weight: 20, unit: 'kg', side: 'left' },
      { reps: 8, weight: 20, unit: 'kg', side: 'right' },
    ]
    expect(addSet(sets, { unilateral: true }, 'warmup')).toEqual([
      { reps: 8, weight: 20, unit: 'kg', type: 'warmup', side: 'left' },
      { reps: 8, weight: 20, unit: 'kg', type: 'warmup', side: 'right' },
      ...sets,
    ])
  })
})

describe('matchSides', () => {
  it('splits sets not yet logged into pairs when switching to a unilateral exercise', () => {
    const sets: SetEntry[] = [
      { reps: 8, weight: 60, unit: 'kg', done: true },
      { reps: 0, weight: 60, unit: 'kg' },
    ]
    expect(matchSides(sets, true)).toEqual([
      { reps: 8, weight: 60, unit: 'kg', done: true },
      { reps: 0, weight: 60, unit: 'kg', side: 'left' },
      { reps: 0, weight: 60, unit: 'kg', side: 'right' },
    ])
  })

  it('merges pairs not yet logged into single sets when switching to a bilateral exercise', () => {
    const sets: SetEntry[] = [
      { reps: 8, weight: 20, unit: 'kg', side: 'left', done: true },
      { reps: 7, weight: 20, unit: 'kg', side: 'right', done: true },
      { reps: 0, weight: 20, unit: 'kg', side: 'left' },
      { reps: 0, weight: 20, unit: 'kg', side: 'right' },
    ]
    expect(matchSides(sets, false)).toEqual([sets[0], sets[1], { reps: 0, weight: 20, unit: 'kg' }])
  })

  it('leaves sets alone when they already match', () => {
    const sets: SetEntry[] = [
      { ...blank, side: 'left' },
      { ...blank, side: 'right' },
    ]
    expect(matchSides(sets, true)).toEqual(sets)
  })
})
