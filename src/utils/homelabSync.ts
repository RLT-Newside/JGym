// Copyright (C) 2024-2026 Justin Marty (RLT-Newside). Licensed under GPL-3.0.
import { Capacitor, CapacitorHttp } from '@capacitor/core'
import { STORAGE_KEYS } from '../data/storage'
import { storeGet, storeRemove, storeSet } from '../data/store'
import { collectBackup } from './backup'

/** Where the homelab sync server is and the token to get in. Device-only, never exported. */
export interface SyncConfig {
  url: string
  token: string
}

/** Outcome of the last sync on this device. */
export interface SyncState {
  lastSyncAt?: string
  lastHash?: string
  lastError?: string
}

/** What the server says about itself (`GET /api/status`). */
export interface ServerStatus {
  version: string
  lastSyncAt: string | null
  latestBackup: string | null
  sessions: number
  exercises: number
}

// Unchanged data still goes out once an hour, so the server's last-sync time shows the phone checked in.
const RESEND_UNCHANGED_MS = 60 * 60 * 1000
// Away from home the server is unreachable: give up quickly.
const CONNECT_TIMEOUT_MS = 5000
const READ_TIMEOUT_MS = 30000
const NOT_A_SERVER = 'Not a JGym sync server at this address'

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

function readJson(key: string): unknown {
  try {
    const raw = storeGet(key)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export function loadSyncConfig(): SyncConfig | null {
  const config = readJson(STORAGE_KEYS.syncConfig)
  return isObject(config) && typeof config.url === 'string' && typeof config.token === 'string'
    ? { url: config.url, token: config.token }
    : null
}

export function saveSyncConfig(config: SyncConfig | null) {
  if (config) storeSet(STORAGE_KEYS.syncConfig, JSON.stringify(config))
  else storeRemove(STORAGE_KEYS.syncConfig)
}

export function loadSyncState(): SyncState {
  const state = readJson(STORAGE_KEYS.syncState)
  return isObject(state) ? (state as SyncState) : {}
}

export function saveSyncState(state: SyncState) {
  storeSet(STORAGE_KEYS.syncState, JSON.stringify(state))
}

/** Cleans up a typed server address; assumes http:// when no scheme is given. Null when it is no http(s) address. */
export function normalizeServerUrl(input: string): string | null {
  const trimmed = input.trim()
  if (!trimmed) return null
  const withScheme = /^[a-z][a-z\d+.-]*:\/\//i.test(trimmed) ? trimmed : `http://${trimmed}`
  try {
    const url = new URL(withScheme)
    if ((url.protocol !== 'http:' && url.protocol !== 'https:') || !url.hostname) return null
    return withScheme.replace(/\/+$/, '')
  } catch {
    return null
  }
}

async function request(config: SyncConfig, method: 'GET' | 'PUT', path: string, body?: unknown) {
  const url = config.url + path
  const headers: Record<string, string> = { Authorization: `Bearer ${config.token}` }
  if (body !== undefined) headers['Content-Type'] = 'application/json'

  if (Capacitor.isNativePlatform()) {
    // Native HTTP: the web view runs on https://localhost and could not reach a plain-http server.
    const res = await CapacitorHttp.request({
      url,
      method,
      headers,
      data: body,
      connectTimeout: CONNECT_TIMEOUT_MS,
      readTimeout: READ_TIMEOUT_MS,
    })
    return { status: res.status, data: res.data as unknown }
  }

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), READ_TIMEOUT_MS)
  try {
    const res = await fetch(url, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal,
    })
    const text = await res.text()
    let data: unknown = null
    try {
      data = text ? JSON.parse(text) : null
    } catch {
      data = text
    }
    return { status: res.status, data }
  } finally {
    clearTimeout(timer)
  }
}

function failure(status: number, notFound: string): string {
  if (status === 401) return 'Wrong token'
  if (status === 403) return 'This token can only read: use JGYM_TOKEN'
  if (status === 404) return notFound
  if (status === 413) return 'Backup too large for the server (raise MAX_BODY_MB)'
  return `Server error (${status})`
}

async function call(config: SyncConfig, method: 'GET' | 'PUT', path: string, body?: unknown, notFound = NOT_A_SERVER) {
  let res: { status: number; data: unknown }
  try {
    res = await request(config, method, path, body)
  } catch {
    throw new Error('Server not reachable')
  }
  if (res.status < 200 || res.status >= 300) throw new Error(failure(res.status, notFound))
  return res.data
}

// Small fast string hash (cyrb53); it only tells whether the data changed since the last sync.
function hash(text: string): string {
  let h1 = 0xdeadbeef
  let h2 = 0x41c6ce57
  for (let i = 0; i < text.length; i++) {
    const ch = text.charCodeAt(i)
    h1 = Math.imul(h1 ^ ch, 2654435761)
    h2 = Math.imul(h2 ^ ch, 1597334677)
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909)
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909)
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36)
}

const canonical = (data: Record<string, unknown>) =>
  JSON.stringify(Object.fromEntries(Object.entries(data).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))))

/**
 * Sends this device's backup to the sync server. Skips the upload when nothing changed and the
 * last sync is less than an hour old, unless forced. Never throws: failures end up in `lastError`.
 */
export async function syncNow(config: SyncConfig, { force = false } = {}): Promise<SyncState> {
  const state = loadSyncState()
  const backup = collectBackup()
  const digest = hash(canonical(backup))
  const recent = !!state.lastSyncAt && Date.now() - Date.parse(state.lastSyncAt) < RESEND_UNCHANGED_MS
  if (!force && !state.lastError && state.lastHash === digest && recent) return state

  let next: SyncState
  try {
    await call(config, 'PUT', '/api/snapshot', backup)
    next = { lastSyncAt: new Date().toISOString(), lastHash: digest }
  } catch (error) {
    next = { ...state, lastError: (error as Error).message }
  }
  saveSyncState(next)
  return next
}

/** Checks address and token; throws with a readable message. */
export async function checkServer(config: SyncConfig): Promise<ServerStatus> {
  const data = await call(config, 'GET', '/api/status')
  if (!isObject(data) || typeof data.version !== 'string') throw new Error(NOT_A_SERVER)
  return data as unknown as ServerStatus
}

/** The latest backup stored on the server, for restoring this device. */
export async function downloadBackup(config: SyncConfig): Promise<Record<string, unknown>> {
  const data = await call(config, 'GET', '/api/snapshot', undefined, 'No backup on the server yet')
  if (!isObject(data)) throw new Error('The server sent no backup')
  return data
}
