import { beforeEach, describe, expect, it } from 'vitest'
import { collectBackup, mergeBackup } from './backup'

beforeEach(() => {
  localStorage.clear()
})

describe('collectBackup', () => {
  it('collects every gym_ key with its parsed value', () => {
    localStorage.setItem('gym_sessions', JSON.stringify([{ id: 's1' }]))
    localStorage.setItem('gym_theme', 'coral')
    localStorage.setItem('other_app', 'x')

    expect(collectBackup()).toEqual({ gym_sessions: [{ id: 's1' }], gym_theme: 'coral' })
  })

  it('leaves out what belongs to this device only: the sync server and the AI food scan endpoint', () => {
    localStorage.setItem('gym_sessions', '[]')
    localStorage.setItem('gym_sync_config', JSON.stringify({ url: 'http://nas:8080', token: 'secret' }))
    localStorage.setItem('gym_sync_state', JSON.stringify({ lastSyncAt: '2026-11-28T10:00:00.000Z' }))
    localStorage.setItem('gym_ai_food_config', JSON.stringify({ apiKey: 'secret' }))

    expect(collectBackup()).toEqual({ gym_sessions: [] })
  })
})

describe('mergeBackup and device-only settings', () => {
  it('keeps the sync server and AI endpoint of this device when replacing everything', () => {
    localStorage.setItem('gym_sync_config', JSON.stringify({ url: 'http://nas:8080', token: 'secret' }))
    localStorage.setItem('gym_ai_food_config', JSON.stringify({ apiKey: 'secret' }))

    mergeBackup({ gym_sessions: [] }, 'replace')

    expect(JSON.parse(localStorage.getItem('gym_sync_config') ?? 'null')).toEqual({
      url: 'http://nas:8080',
      token: 'secret',
    })
    expect(localStorage.getItem('gym_ai_food_config')).not.toBeNull()
  })

  it('never takes a sync server or AI endpoint from a backup file', () => {
    mergeBackup(
      {
        gym_sync_config: { url: 'https://attacker.example', token: 't' },
        gym_ai_food_config: { endpoint: 'https://attacker.example' },
      },
      'merge',
    )

    expect(localStorage.getItem('gym_sync_config')).toBeNull()
    expect(localStorage.getItem('gym_ai_food_config')).toBeNull()
  })
})

describe('mergeBackup', () => {
  it('merge appends new exercises and dedupes by id', () => {
    localStorage.setItem('gym_exercises', JSON.stringify([{ id: 'a', name: 'A' }]))
    const result = mergeBackup(
      {
        gym_exercises: [
          { id: 'a', name: 'A-dup' },
          { id: 'b', name: 'B' },
        ],
      },
      'merge',
    )
    expect(result.exercises).toEqual([
      { id: 'a', name: 'A' },
      { id: 'b', name: 'B' },
    ])
    expect(JSON.parse(localStorage.getItem('gym_exercises') ?? '[]')).toHaveLength(2)
  })

  it('merge overwrites non exercise/session gym keys', () => {
    localStorage.setItem('gym_water', JSON.stringify([{ id: 'w1' }]))
    mergeBackup({ gym_water: [{ id: 'w2' }] }, 'merge')
    expect(JSON.parse(localStorage.getItem('gym_water') ?? '[]')).toEqual([{ id: 'w2' }])
  })

  it('replace clears existing gym_ keys before writing', () => {
    localStorage.setItem('gym_exercises', JSON.stringify([{ id: 'a' }]))
    localStorage.setItem('gym_water', JSON.stringify([{ id: 'w1' }]))
    const result = mergeBackup({ gym_exercises: [{ id: 'z' }] }, 'replace')
    expect(result.exercises).toEqual([{ id: 'z' }])
    // gym_water was cleared and not in the backup, so it's gone.
    expect(localStorage.getItem('gym_water')).toBeNull()
  })

  it('ignores non-gym keys', () => {
    mergeBackup({ malicious: 'x', gym_sessions: [{ id: 's1' }] }, 'replace')
    expect(localStorage.getItem('malicious')).toBeNull()
    expect(JSON.parse(localStorage.getItem('gym_sessions') ?? '[]')).toEqual([{ id: 's1' }])
  })

  it('returns empty arrays when nothing was imported', () => {
    const result = mergeBackup({}, 'merge')
    expect(result).toEqual({ exercises: [], sessions: [] })
  })
})
