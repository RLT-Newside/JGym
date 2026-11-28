// Copyright (C) 2024-2026 Justin Marty (RLT-Newside). Licensed under GPL-3.0.
import { App } from '@capacitor/app'
import { useCallback, useEffect, useRef, useState } from 'react'
import { isDemoMode } from '../data/store'
import type { Session } from '../types'
import {
  checkServer,
  downloadBackup,
  loadSyncConfig,
  loadSyncState,
  type ServerStatus,
  type SyncConfig,
  type SyncState,
  saveSyncConfig,
  saveSyncState,
  syncNow,
} from '../utils/homelabSync'

// Lets a saved workout settle (summary, plan day) before the backup goes out.
const AFTER_CHANGE_DELAY_MS = 2000

export interface HomelabSync {
  config: SyncConfig | null
  state: SyncState
  syncing: boolean
  /** Sets up (or with null removes) the server; the next sync starts from scratch. */
  saveConfig: (config: SyncConfig | null) => void
  /** Uploads now, even when nothing changed. */
  syncNow: () => Promise<void>
  checkServer: (config: SyncConfig) => Promise<ServerStatus>
  downloadBackup: () => Promise<Record<string, unknown>>
}

/**
 * Keeps the homelab sync server up to date: syncs when the app starts, when it comes back to
 * the foreground (e.g. after arriving home) and shortly after sessions change. Off in demo mode
 * and while no server is set up. Failures, like being away from home, only end up in `state`.
 */
export function useHomelabSync(sessions: Session[]): HomelabSync {
  const [config, setConfig] = useState<SyncConfig | null>(loadSyncConfig)
  const [state, setState] = useState<SyncState>(loadSyncState)
  const [syncing, setSyncing] = useState(false)
  const busy = useRef(false)

  const run = useCallback(
    async (force: boolean) => {
      if (!config || isDemoMode() || busy.current) return
      busy.current = true
      setSyncing(true)
      try {
        setState(await syncNow(config, { force }))
      } finally {
        busy.current = false
        setSyncing(false)
      }
    },
    [config],
  )
  const runRef = useRef(run)
  runRef.current = run

  useEffect(() => {
    run(false)
    const listener = App.addListener('appStateChange', ({ isActive }) => {
      if (isActive) runRef.current(false)
    })
    return () => {
      Promise.resolve(listener).then((l) => l.remove())
    }
  }, [run])

  const firstSessions = useRef(true)
  useEffect(() => {
    if (firstSessions.current) {
      firstSessions.current = false
      return
    }
    const timer = setTimeout(() => runRef.current(false), AFTER_CHANGE_DELAY_MS)
    return () => clearTimeout(timer)
  }, [sessions])

  const saveConfig = useCallback((next: SyncConfig | null) => {
    saveSyncConfig(next)
    saveSyncState({})
    setState({})
    setConfig(next)
  }, [])

  return {
    config,
    state,
    syncing,
    saveConfig,
    syncNow: () => run(true),
    checkServer,
    downloadBackup: () => (config ? downloadBackup(config) : Promise.reject(new Error('No sync server set up'))),
  }
}
