import { describe, expect, it } from 'vitest'
import { formatDate, formatRelativeDate, formatSet, formatSetsSummary, formatTimer, todayISO } from './format'

describe('formatTimer', () => {
  it('formats seconds under one hour as MM:SS', () => {
    expect(formatTimer(0)).toBe('00:00')
    expect(formatTimer(59)).toBe('00:59')
    expect(formatTimer(60)).toBe('01:00')
    expect(formatTimer(3599)).toBe('59:59')
  })

  it('formats seconds over one hour as H:MM:SS', () => {
    expect(formatTimer(3600)).toBe('1:00:00')
    expect(formatTimer(3661)).toBe('1:01:01')
    expect(formatTimer(7322)).toBe('2:02:02')
  })
})

describe('formatSetsSummary', () => {
  it('formats single set', () => {
    expect(formatSetsSummary([{ reps: 10, weight: 60, unit: 'kg' }])).toBe('10×60kg')
  })

  it('formats multiple sets joined by comma', () => {
    expect(
      formatSetsSummary([
        { reps: 10, weight: 60, unit: 'kg' },
        { reps: 8, weight: 65, unit: 'kg' },
      ]),
    ).toBe('10×60kg, 8×65kg')
  })

  it('returns empty string for no sets', () => {
    expect(formatSetsSummary([])).toBe('')
  })

  it('handles lbs unit', () => {
    expect(formatSetsSummary([{ reps: 5, weight: 135, unit: 'lbs' }])).toBe('5×135lbs')
  })

  it('shows spot reps and sides of each set', () => {
    expect(
      formatSetsSummary([
        { reps: 7, weight: 80, unit: 'kg', spotReps: 2 },
        { reps: 8, weight: 20, unit: 'kg', side: 'left' },
        { reps: 7, weight: 20, unit: 'kg', side: 'right' },
      ]),
    ).toBe('7+2×80kg, L 8×20kg, R 7×20kg')
  })
})

describe('formatSet', () => {
  it('formats a plain set', () => {
    expect(formatSet({ reps: 10, weight: 60, unit: 'kg' })).toBe('10×60kg')
  })

  it('appends spot reps to the own reps', () => {
    expect(formatSet({ reps: 7, weight: 80, unit: 'kg', spotReps: 2 })).toBe('7+2×80kg')
  })

  it('leaves out zero spot reps', () => {
    expect(formatSet({ reps: 7, weight: 80, unit: 'kg', spotReps: 0 })).toBe('7×80kg')
  })

  it('prefixes the side of a unilateral set', () => {
    expect(formatSet({ reps: 8, weight: 20, unit: 'kg', side: 'left' })).toBe('L 8×20kg')
    expect(formatSet({ reps: 6, weight: 20, unit: 'kg', side: 'right', spotReps: 1 })).toBe('R 6+1×20kg')
  })

  it('takes a custom separator', () => {
    expect(formatSet({ reps: 7, weight: 80, unit: 'kg', spotReps: 2 }, ' × ')).toBe('7+2 × 80kg')
  })
})

describe('todayISO', () => {
  it('returns today in YYYY-MM-DD format', () => {
    const result = todayISO()
    expect(result).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    expect(result).toBe(new Date().toISOString().split('T')[0])
  })
})

describe('formatRelativeDate', () => {
  it('returns Today for today', () => {
    const today = new Date().toISOString()
    expect(formatRelativeDate(today)).toBe('Today')
  })

  it('returns Yesterday for 1 day ago', () => {
    const d = new Date()
    d.setDate(d.getDate() - 1)
    expect(formatRelativeDate(d.toISOString())).toBe('Yesterday')
  })

  it('returns N days ago for 2–6 days ago', () => {
    const d = new Date()
    d.setDate(d.getDate() - 3)
    expect(formatRelativeDate(d.toISOString())).toBe('3 days ago')
  })

  it('returns Nw ago for 7+ days', () => {
    const d = new Date()
    d.setDate(d.getDate() - 14)
    expect(formatRelativeDate(d.toISOString())).toBe('2w ago')
  })
})

describe('formatDate', () => {
  it('returns localized short date', () => {
    const result = formatDate('2024-06-15T00:00:00.000Z')
    expect(result).toContain('Jun')
  })
})
