// Copyright (C) 2024-2026 Justin Marty (RLT-Newside). Licensed under GPL-3.0.
import { Capacitor } from '@capacitor/core'
import { useCallback, useEffect, useRef, useState } from 'react'
import type { Exercise, Session, SessionExerciseEntry } from '../types'
import { buildWorkoutNotification, type WorkoutNotificationContent } from '../utils/workoutNotification'

export interface WorkoutNotificationSession {
  id: string
  label: string
  startTime: number
  entries: SessionExerciseEntry[]
}

interface UpdateOptions extends WorkoutNotificationContent {
  sessionId: string
  startTime: number
  color?: string
}

interface WorkoutNotificationPlugin {
  update: (o: UpdateOptions) => Promise<{ shown: boolean }>
  clear: () => Promise<void>
  requestPermission: () => Promise<{ granted: boolean }>
}

function getPlugin(): WorkoutNotificationPlugin | null {
  if (!Capacitor.isNativePlatform()) return null
  const plugins = (window as { Capacitor?: { Plugins?: Record<string, unknown> } }).Capacitor?.Plugins
  return (plugins?.WorkoutNotification as WorkoutNotificationPlugin) ?? null
}

// Older APKs lack the plugin and a bridge can throw synchronously; neither may break training.
function safely<T>(fn: () => Promise<T>): Promise<T | undefined> {
  return Promise.resolve()
    .then(fn)
    .catch(() => undefined)
}

function brandColor(): string | undefined {
  const value = getComputedStyle(document.documentElement).getPropertyValue('--color-brand').trim()
  return /^#[0-9a-f]{6}$/i.test(value) ? value : undefined
}

const CLEARED = 'cleared'

/**
 * Mirrors the running workout into an ongoing Android notification — lock screen, Samsung
 * Now Bar and status bar chip (an Android 16 Live Update where supported). The next set,
 * its weight from last time and the PR stay visible without unlocking the phone.
 */
export function useWorkoutNotification(
  active: WorkoutNotificationSession | null,
  exercises: Exercise[],
  sessions: Session[],
) {
  // Last payload sent, so re-renders with unchanged content do not repost.
  const posted = useRef<string | null>(null)
  const [permissionGrants, setPermissionGrants] = useState(0)

  useEffect(() => {
    const plugin = getPlugin()
    if (!plugin) return
    if (!active) {
      // Also removes a notification left over from a session that ended while the app was closed.
      if (posted.current !== CLEARED) safely(() => plugin.clear())
      posted.current = CLEARED
      return
    }
    const content = buildWorkoutNotification(active.entries, exercises, sessions, active.label)
    const payload: UpdateOptions = {
      sessionId: active.id,
      startTime: active.startTime,
      ...content,
      color: brandColor(),
    }
    const key = JSON.stringify(payload)
    if (key === posted.current) return
    posted.current = key
    safely(() => plugin.update(payload))
  }, [active, exercises, sessions, permissionGrants])

  /** Ask for the notification permission (Android 13+); call it when the user starts a session. */
  const requestPermission = useCallback(() => {
    const plugin = getPlugin()
    if (!plugin) return
    safely(() => plugin.requestPermission()).then((result) => {
      if (!result?.granted) return
      posted.current = null
      setPermissionGrants((n) => n + 1)
    })
  }, [])

  return { requestPermission }
}
