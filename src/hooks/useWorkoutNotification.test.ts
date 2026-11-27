import { Capacitor } from '@capacitor/core'
import { act, renderHook, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Exercise } from '../types'
import { useWorkoutNotification, type WorkoutNotificationSession } from './useWorkoutNotification'

const bench: Exercise = {
  id: 'bench',
  name: 'Bench Press',
  muscleGroups: [],
  primaryMuscles: [],
  secondaryMuscles: [],
  notes: '',
  createdAt: '2026-01-01',
}

const session: WorkoutNotificationSession = {
  id: 's1',
  label: 'Push',
  startTime: 1_795_000_000_000,
  entries: [{ exerciseId: 'bench', sets: [{ reps: 0, weight: 0, unit: 'kg' }] }],
}

function installPlugin(overrides: Record<string, unknown> = {}) {
  const plugin = {
    update: vi.fn(async (_o: unknown) => ({ shown: true })),
    clear: vi.fn(async () => {}),
    requestPermission: vi.fn(async () => ({ granted: true })),
    ...overrides,
  }
  ;(window as unknown as { Capacitor: unknown }).Capacitor = { Plugins: { WorkoutNotification: plugin } }
  return plugin
}

type Props = { active: WorkoutNotificationSession | null; exercises: Exercise[] }

function renderNotification(initialProps: Props) {
  return renderHook(({ active, exercises }: Props) => useWorkoutNotification(active, exercises, []), { initialProps })
}

beforeEach(() => {
  vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(true)
})

afterEach(() => {
  vi.restoreAllMocks()
  delete (window as unknown as { Capacitor?: unknown }).Capacitor
})

describe('useWorkoutNotification', () => {
  it('posts the next set of the running session', async () => {
    const plugin = installPlugin()
    renderNotification({ active: session, exercises: [bench] })
    await waitFor(() =>
      expect(plugin.update).toHaveBeenCalledWith({
        sessionId: 's1',
        startTime: 1_795_000_000_000,
        title: 'Bench Press',
        text: 'Set 1/1 · No history yet',
        done: 0,
        total: 1,
      }),
    )
  })

  it('reposts only when the content changes', async () => {
    const plugin = installPlugin()
    const { rerender } = renderNotification({ active: session, exercises: [bench] })
    await waitFor(() => expect(plugin.update).toHaveBeenCalledTimes(1))

    rerender({ active: { ...session, entries: [...session.entries] }, exercises: [bench] })
    rerender({
      active: {
        ...session,
        entries: [{ exerciseId: 'bench', sets: [{ reps: 8, weight: 80, unit: 'kg', done: true }] }],
      },
      exercises: [bench],
    })

    await waitFor(() => expect(plugin.update).toHaveBeenCalledTimes(2))
    expect(plugin.update).toHaveBeenLastCalledWith(expect.objectContaining({ title: 'Push', text: 'All sets logged' }))
  })

  it('removes the notification when the session ends', async () => {
    const plugin = installPlugin()
    const { rerender } = renderNotification({ active: session, exercises: [bench] })
    await waitFor(() => expect(plugin.update).toHaveBeenCalled())

    rerender({ active: null, exercises: [bench] })

    await waitFor(() => expect(plugin.clear).toHaveBeenCalledTimes(1))
  })

  it('clears a leftover notification once while no session runs', async () => {
    const plugin = installPlugin()
    const { rerender } = renderNotification({ active: null, exercises: [] })
    rerender({ active: null, exercises: [bench] })
    await waitFor(() => expect(plugin.clear).toHaveBeenCalledTimes(1))
    expect(plugin.update).not.toHaveBeenCalled()
  })

  it('posts again once the user grants the notification permission', async () => {
    const plugin = installPlugin({ update: vi.fn(async () => ({ shown: false })) })
    const { result } = renderNotification({ active: session, exercises: [bench] })
    await waitFor(() => expect(plugin.update).toHaveBeenCalledTimes(1))

    act(() => result.current.requestPermission())

    await waitFor(() => expect(plugin.update).toHaveBeenCalledTimes(2))
    expect(plugin.requestPermission).toHaveBeenCalledTimes(1)
  })

  it('does not post again when the permission is denied', async () => {
    const plugin = installPlugin({ requestPermission: vi.fn(async () => ({ granted: false })) })
    const { result } = renderNotification({ active: session, exercises: [bench] })
    await waitFor(() => expect(plugin.update).toHaveBeenCalledTimes(1))

    act(() => result.current.requestPermission())

    await waitFor(() => expect(plugin.requestPermission).toHaveBeenCalled())
    expect(plugin.update).toHaveBeenCalledTimes(1)
  })

  it('survives a plugin that throws instead of rejecting', async () => {
    const plugin = installPlugin({
      update: vi.fn(() => {
        throw new Error('bridge gone')
      }),
    })
    renderNotification({ active: session, exercises: [bench] })
    await waitFor(() => expect(plugin.update).toHaveBeenCalled())
  })

  it('does nothing on the web', () => {
    vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(false)
    const plugin = installPlugin()
    const { result } = renderNotification({ active: session, exercises: [bench] })
    result.current.requestPermission()
    expect(plugin.update).not.toHaveBeenCalled()
    expect(plugin.requestPermission).not.toHaveBeenCalled()
  })
})
