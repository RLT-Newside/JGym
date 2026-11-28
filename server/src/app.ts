// Copyright (C) 2024-2026 Justin Marty (RLT-Newside). Licensed under GPL-3.0.
import { createHash, timingSafeEqual } from 'node:crypto'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { isSnapshot, readTrainingData, type Snapshot } from './data.ts'
import { buildMetricFamilies, renderMetrics } from './metrics.ts'
import { bodyweightRows, exerciseRows, exerciseStats, nutritionRows, sessionRows, weekRows } from './stats.ts'
import type { SnapshotStore } from './store.ts'

export interface AppOptions {
  store: SnapshotStore
  /** Token of the app: may read and write. */
  token: string
  /** Optional token for Prometheus and Grafana: may only read. */
  readToken?: string
  maxBodyBytes: number
  version: string
  now?: () => Date
}

class HttpError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

type Access = 'none' | 'read' | 'write'

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Authorization, Content-Type',
  'Access-Control-Allow-Methods': 'GET, PUT, OPTIONS',
}

// Hashing first gives both sides the same length, which timingSafeEqual needs.
const digest = (value: string) => createHash('sha256').update(value).digest()
const sameToken = (given: string, expected: string) => timingSafeEqual(digest(given), digest(expected))

function accessOf(req: IncomingMessage, token: string, readToken?: string): Access {
  const given = /^Bearer\s+(.+)$/i.exec(req.headers.authorization ?? '')?.[1].trim()
  if (!given) return 'none'
  if (sameToken(given, token)) return 'write'
  if (readToken && sameToken(given, readToken)) return 'read'
  return 'none'
}

function send(res: ServerResponse, status: number, body: string, headers: Record<string, string>) {
  res.writeHead(status, { ...CORS, ...headers, 'Content-Length': String(Buffer.byteLength(body)) })
  res.end(body)
}

const sendJson = (res: ServerResponse, status: number, value: unknown, headers: Record<string, string> = {}) =>
  send(res, status, JSON.stringify(value), { 'Content-Type': 'application/json; charset=utf-8', ...headers })

const download = (name: string) => ({ 'Content-Disposition': `attachment; filename="${name}"` })

async function readBody(req: IncomingMessage, limit: number): Promise<string> {
  if (Number(req.headers['content-length']) > limit) throw new HttpError(413, 'backup too large')
  const chunks: Buffer[] = []
  let size = 0
  for await (const chunk of req as AsyncIterable<Buffer>) {
    size += chunk.length
    if (size > limit) throw new HttpError(413, 'backup too large')
    chunks.push(chunk)
  }
  return Buffer.concat(chunks).toString('utf8')
}

function parseSnapshot(body: string): Snapshot {
  let value: unknown
  try {
    value = JSON.parse(body)
  } catch {
    throw new HttpError(400, 'body is not JSON')
  }
  if (!isSnapshot(value)) throw new HttpError(400, 'body is not a JGym backup')
  return Object.fromEntries(Object.entries(value).filter(([key]) => key.startsWith('gym_')))
}

/** Request handler of the sync server. */
export function createApp(options: AppOptions) {
  const { store } = options
  const now = options.now ?? (() => new Date())

  const training = async () => readTrainingData((await store.latest())?.snapshot ?? {})

  const history: Record<string, (url: URL) => Promise<unknown>> = {
    sessions: async () => sessionRows(await training()),
    weeks: async () => weekRows(await training(), now()),
    exercises: async (url) => exerciseRows(await training(), url.searchParams.get('exercise') || undefined),
    bodyweight: async () => bodyweightRows(await training()),
    nutrition: async () => nutritionRows(await training()),
  }

  async function route(req: IncomingMessage, res: ServerResponse, url: URL) {
    const method = req.method ?? 'GET'
    const access = accessOf(req, options.token, options.readToken)
    const allow = (level: 'read' | 'write') => {
      if (access === 'none') throw new HttpError(401, 'missing or wrong token')
      if (level === 'write' && access !== 'write') throw new HttpError(403, 'this token can only read')
    }
    const only = (...methods: string[]) => {
      if (!methods.includes(method)) throw new HttpError(405, `use ${methods.join(' or ')}`)
    }
    const path = url.pathname

    if (path === '/health') {
      only('GET')
      return sendJson(res, 200, { status: 'ok', version: options.version })
    }

    if (path === '/metrics') {
      only('GET')
      allow('read')
      const syncedAt = (await store.lastSyncAt()) ?? undefined
      const text = renderMetrics(buildMetricFamilies(await training(), now(), syncedAt))
      return send(res, 200, text, { 'Content-Type': 'text/plain; version=0.0.4; charset=utf-8' })
    }

    if (path === '/api/status') {
      only('GET')
      allow('read')
      const latest = await store.latest()
      const data = readTrainingData(latest?.snapshot ?? {})
      return sendJson(res, 200, {
        version: options.version,
        lastSyncAt: (await store.lastSyncAt())?.toISOString() ?? null,
        latestBackup: latest?.version.savedAt ?? null,
        sessions: data.sessions.length,
        exercises: data.exercises.length,
      })
    }

    if (path === '/api/snapshot') {
      only('GET', 'PUT')
      if (method === 'PUT') {
        allow('write')
        const snapshot = parseSnapshot(await readBody(req, options.maxBodyBytes))
        return sendJson(res, 200, await store.save(snapshot, now()))
      }
      allow('read')
      const latest = await store.latest()
      if (!latest) throw new HttpError(404, 'no backup stored yet')
      return sendJson(res, 200, latest.snapshot, download(`jgym-backup-${latest.version.savedAt.slice(0, 10)}.json`))
    }

    if (path === '/api/records') {
      only('GET')
      allow('read')
      return sendJson(res, 200, exerciseStats(await training()))
    }

    if (path === '/api/backups') {
      only('GET')
      allow('read')
      return sendJson(res, 200, await store.list())
    }

    const backupId = /^\/api\/backups\/([^/]+)$/.exec(path)?.[1]
    if (backupId) {
      only('GET')
      allow('read')
      const snapshot = await store.get(backupId)
      if (!snapshot) throw new HttpError(404, 'no backup with this id')
      return sendJson(res, 200, snapshot, download(`jgym-backup-${backupId}.json`))
    }

    const kind = /^\/api\/history\/([a-z]+)$/.exec(path)?.[1]
    if (kind && kind in history) {
      only('GET')
      allow('read')
      return sendJson(res, 200, await history[kind](url))
    }

    throw new HttpError(404, 'not found')
  }

  return (req: IncomingMessage, res: ServerResponse) => {
    if (req.method === 'OPTIONS') return send(res, 204, '', {})
    const url = new URL(req.url ?? '/', 'http://localhost')
    route(req, res, url).catch((error: unknown) => {
      if (res.headersSent) return
      if (error instanceof HttpError) {
        const extra: Record<string, string> = {}
        if (error.status === 401) extra['WWW-Authenticate'] = 'Bearer'
        if (error.status === 413) extra.Connection = 'close'
        return sendJson(res, error.status, { error: error.message }, extra)
      }
      console.error(error)
      sendJson(res, 500, { error: 'internal error' })
    })
  }
}
