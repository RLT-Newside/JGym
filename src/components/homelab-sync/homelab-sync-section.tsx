// Copyright (C) 2024-2026 Justin Marty (RLT-Newside). Licensed under GPL-3.0.
import { CloudDownload, Merge, RefreshCw, Replace, Server, TriangleAlert, Unplug } from 'lucide-react'
import { useState } from 'react'
import type { HomelabSync } from '../../hooks/useHomelabSync'
import { normalizeServerUrl } from '../../utils/homelabSync'
import { Button } from '../button/button'

interface Props {
  sync: HomelabSync
  demoMode: boolean
  onRestore: (data: Record<string, unknown>, mode: 'merge' | 'replace') => void
}

const INPUT =
  'w-full glass rounded-xl px-3 py-2 text-xs placeholder:text-white/20 focus:outline-none focus:border-brand/40 focus:bg-white/[0.06]'

const isPlainHttp = (url: string | null) => !!url?.startsWith('http://')

function PlainHttpWarning() {
  return (
    <p className="flex items-start gap-1.5 text-[10px] text-amber-300/70 leading-relaxed">
      <TriangleAlert size={11} className="mt-px flex-shrink-0" />
      http:// sends your data and the token unencrypted over the network. Fine through Tailscale; on Wi-Fi prefer https.
    </p>
  )
}

function Setup({ sync }: { sync: HomelabSync }) {
  const [url, setUrl] = useState('')
  const [token, setToken] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [checking, setChecking] = useState(false)
  const address = normalizeServerUrl(url)

  const connect = async () => {
    setError(null)
    if (!address) return setError('Enter the server address, e.g. http://192.168.1.10:8080')
    if (!token.trim()) return setError('Enter the token (JGYM_TOKEN of the server)')
    const config = { url: address, token: token.trim() }
    setChecking(true)
    try {
      await sync.checkServer(config)
      sync.saveConfig(config)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setChecking(false)
    }
  }

  return (
    <div className="space-y-2">
      <input
        aria-label="Server URL"
        type="url"
        inputMode="url"
        autoCapitalize="none"
        autoCorrect="off"
        value={url}
        onChange={(e) => setUrl(e.target.value)}
        placeholder="http://192.168.1.10:8080"
        className={INPUT}
      />
      <input
        aria-label="Server token"
        type="password"
        value={token}
        onChange={(e) => setToken(e.target.value)}
        placeholder="Token (JGYM_TOKEN)"
        className={INPUT}
      />
      {isPlainHttp(address) && <PlainHttpWarning />}
      {error && <p className="text-[10px] text-red-400/80">{error}</p>}
      <Button onClick={connect} disabled={checking} className="w-full flex items-center justify-center gap-2">
        <Server size={14} /> {checking ? 'Checking…' : 'Connect'}
      </Button>
    </div>
  )
}

function Connected({ sync, onRestore }: { sync: HomelabSync; onRestore: Props['onRestore'] }) {
  const [backup, setBackup] = useState<Record<string, unknown> | null>(null)
  const [restoreError, setRestoreError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const { config, state } = sync
  if (!config) return null
  const sessions = backup && Array.isArray(backup.gym_sessions) ? backup.gym_sessions.length : 0

  const loadBackup = async () => {
    setRestoreError(null)
    setLoading(true)
    try {
      setBackup(await sync.downloadBackup())
    } catch (e) {
      setRestoreError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-3">
      <div className="space-y-1">
        <p className="text-xs text-white/60 break-all">{config.url}</p>
        <p className="text-[10px] text-white/40">
          {state.lastSyncAt ? `Last sync: ${new Date(state.lastSyncAt).toLocaleString()}` : 'Not synced yet'}
        </p>
        {state.lastError && <p className="text-[10px] text-amber-300/70">Last try: {state.lastError}</p>}
      </div>
      {isPlainHttp(config.url) && <PlainHttpWarning />}

      <div className="flex gap-3">
        <Button
          variant="secondary"
          onClick={() => sync.syncNow()}
          disabled={sync.syncing}
          className="flex-1 flex items-center justify-center gap-2"
        >
          <RefreshCw size={14} className={sync.syncing ? 'animate-spin' : ''} />{' '}
          {sync.syncing ? 'Syncing…' : 'Sync now'}
        </Button>
        <Button
          variant="secondary"
          onClick={loadBackup}
          disabled={loading}
          className="flex-1 flex items-center justify-center gap-2"
        >
          <CloudDownload size={14} /> Restore from server
        </Button>
      </div>

      {backup && (
        <div className="rounded-xl border border-white/10 p-3 space-y-3">
          <p className="text-xs leading-relaxed">
            Backup on the server with {sessions} session{sessions === 1 ? '' : 's'}. Merge keeps your data and adds what
            is missing; Replace overwrites everything on this phone.
          </p>
          <div className="flex gap-3">
            <Button
              variant="secondary"
              onClick={() => onRestore(backup, 'merge')}
              className="flex-1 flex items-center justify-center gap-2"
            >
              <Merge size={14} /> Merge
            </Button>
            <Button
              variant="danger"
              onClick={() => onRestore(backup, 'replace')}
              className="flex-1 flex items-center justify-center gap-2"
            >
              <Replace size={14} /> Replace
            </Button>
          </div>
          <button
            type="button"
            onClick={() => setBackup(null)}
            className="w-full text-[10px] text-white/30 hover:text-white/50 transition-colors"
          >
            Cancel
          </button>
        </div>
      )}
      {restoreError && <p className="text-[10px] text-red-400/80">{restoreError}</p>}

      <button
        type="button"
        onClick={() => sync.saveConfig(null)}
        className="w-full flex items-center justify-center gap-1 text-[10px] text-white/25 hover:text-white/45 transition-colors py-1"
      >
        <Unplug size={10} /> Disconnect
      </button>
    </div>
  )
}

/** Settings card for the homelab sync server: set it up, see the last sync, restore or disconnect. */
export function HomelabSyncSection({ sync, demoMode, onRestore }: Props) {
  return (
    <div className="glass rounded-xl p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Server size={15} className={sync.config ? 'text-brand' : 'text-white/30'} />
          <h3 className="text-sm font-medium">Homelab Sync</h3>
        </div>
        {sync.config && !demoMode && (
          <span className="text-[9px] bg-brand/10 text-brand px-2 py-0.5 rounded-full font-medium">Connected</span>
        )}
      </div>
      <p className="text-[10px] text-white/30 leading-relaxed">
        Sends a backup to your own JGym sync server whenever the app opens or a workout ends and the server is
        reachable. Prometheus and Grafana read your stats from there.
      </p>
      {demoMode ? (
        <p className="text-[10px] text-white/40">Not available in demo mode.</p>
      ) : sync.config ? (
        <Connected sync={sync} onRestore={onRestore} />
      ) : (
        <Setup sync={sync} />
      )}
    </div>
  )
}
