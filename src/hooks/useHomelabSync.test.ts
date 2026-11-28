import { App } from '@capacitor/app'
import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { isDemoMode } from '../data/store'
import type { Session } from '../types'
import { loadSyncState, saveSyncConfig, saveSyncState, syncNow } from '../utils/homelabSync'
import { useHomelabSync } from './useHomelabSync'

vi.mock('../utils/homelabSync', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../utils/homelabSync')>()),
  syncNow: vi.fn(async () => ({ lastSyncAt: '2026-11-28T10:00:00.000Z' })),
}))

vi.mock('../data/store', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../data/store')>()),
  isDemoMode: vi.fn(() => false),
}))

const config = { url: 'http://nas.local:8080', token: 'secret-token' }
const session = (id: string): Session => ({ id, date: '2026-11-28T09:00:00.000Z', label: '', entries: [] })

// Flushes the effects and the promises they start.
const settle = () => act(async () => {})

beforeEach(() => {
  vi.mocked(syncNow).mockClear()
  vi.mocked(App.addListener).mockClear()
})

afterEach(() => {
  vi.useRealTimers()
  vi.mocked(isDemoMode).mockReturnValue(false)
})

describe('useHomelabSync', () => {
  it('syncs when the app starts once a server is set up', async () => {
    saveSyncConfig(config)

    const { result } = renderHook(() => useHomelabSync([]))
    await settle()

    expect(syncNow).toHaveBeenCalledWith(config, { force: false })
    expect(result.current.state.lastSyncAt).toBe('2026-11-28T10:00:00.000Z')
  })

  it('does nothing while no server is set up', async () => {
    renderHook(() => useHomelabSync([]))
    await settle()

    expect(syncNow).not.toHaveBeenCalled()
  })

  it('does nothing in demo mode', async () => {
    saveSyncConfig(config)
    vi.mocked(isDemoMode).mockReturnValue(true)

    renderHook(() => useHomelabSync([]))
    await settle()

    expect(syncNow).not.toHaveBeenCalled()
  })

  it('syncs when the app comes back to the foreground, e.g. on arriving home', async () => {
    saveSyncConfig(config)
    renderHook(() => useHomelabSync([]))
    await settle()

    const onStateChange = vi.mocked(App.addListener).mock.calls.at(-1)?.[1] as unknown as (s: {
      isActive: boolean
    }) => void
    onStateChange({ isActive: true })
    await settle()

    expect(syncNow).toHaveBeenCalledTimes(2)
  })

  it('syncs shortly after a workout is saved', async () => {
    vi.useFakeTimers()
    saveSyncConfig(config)
    const { rerender } = renderHook(({ sessions }) => useHomelabSync(sessions), {
      initialProps: { sessions: [] as Session[] },
    })
    await settle()

    rerender({ sessions: [session('s1')] })
    await act(async () => {
      vi.advanceTimersByTime(3000)
    })

    expect(syncNow).toHaveBeenCalledTimes(2)
  })

  it('starts over with a new server: forgets the last sync and syncs right away', async () => {
    saveSyncState({ lastSyncAt: '2026-11-20T10:00:00.000Z', lastHash: 'abc' })
    const { result } = renderHook(() => useHomelabSync([]))
    await settle()

    act(() => result.current.saveConfig(config))
    expect(loadSyncState()).toEqual({})
    await settle()

    expect(syncNow).toHaveBeenCalledWith(config, { force: false })
  })

  it('forces an upload on "Sync now"', async () => {
    saveSyncConfig(config)
    const { result } = renderHook(() => useHomelabSync([]))
    await settle()

    await act(() => result.current.syncNow())

    expect(syncNow).toHaveBeenLastCalledWith(config, { force: true })
  })
})
