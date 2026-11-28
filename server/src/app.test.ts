import { mkdtemp, rm } from 'node:fs/promises'
import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createApp } from './app.ts'
import { SnapshotStore } from './store.ts'

const WRITE = 'write-token'
const READ = 'read-token'

let dir: string
let server: Server
let base: string

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'jgym-app-'))
  const app = createApp({
    store: new SnapshotStore(dir, 5),
    token: WRITE,
    readToken: READ,
    maxBodyBytes: 4096,
    version: 'test',
    now: () => new Date('2026-11-28T12:00:00.000Z'),
  })
  server = createServer(app)
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
})

afterEach(async () => {
  await new Promise((resolve) => server.close(resolve))
  await rm(dir, { recursive: true, force: true })
})

const call = (path: string, { token, ...init }: RequestInit & { token?: string } = {}) =>
  fetch(base + path, { ...init, headers: { ...(token && { Authorization: `Bearer ${token}` }), ...init.headers } })

const backup = {
  gym_exercises: [
    {
      id: 'bench',
      name: 'Bench Press',
      muscleGroups: [],
      primaryMuscles: ['Mid Chest'],
      secondaryMuscles: [],
      notes: '',
      createdAt: '',
    },
  ],
  gym_sessions: [
    {
      id: 's1',
      date: '2026-11-24T17:00:00.000Z',
      label: 'Push',
      entries: [{ exerciseId: 'bench', sets: [{ reps: 6, weight: 85, unit: 'kg', done: true }] }],
    },
  ],
}

const upload = (body: unknown, token = WRITE) =>
  call('/api/snapshot', {
    method: 'PUT',
    token,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })

describe('health', () => {
  it('answers without a token', async () => {
    const res = await call('/health')
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ status: 'ok', version: 'test' })
  })
})

describe('auth', () => {
  it('turns away requests without the right token', async () => {
    expect((await call('/api/snapshot')).status).toBe(401)
    expect((await call('/api/snapshot', { token: 'wrong' })).status).toBe(401)
    expect((await call('/metrics')).status).toBe(401)
  })

  it('lets the read token read but not write', async () => {
    await upload(backup)

    expect((await call('/api/snapshot', { token: READ })).status).toBe(200)
    expect((await upload(backup, READ)).status).toBe(403)
  })
})

describe('snapshot', () => {
  it('stores a backup and gives it back as a download', async () => {
    const put = await upload({ ...backup, other: 'dropped' })
    expect(put.status).toBe(200)
    expect(await put.json()).toMatchObject({ changed: true, version: { savedAt: '2026-11-28T12:00:00.000Z' } })

    const res = await call('/api/snapshot', { token: WRITE })
    expect(res.headers.get('content-disposition')).toBe('attachment; filename="jgym-backup-2026-11-28.json"')
    expect(await res.json()).toEqual(backup)
  })

  it('reports no change when the same data comes again', async () => {
    await upload(backup)
    expect(await (await upload(backup)).json()).toMatchObject({ changed: false })
  })

  it('says when nothing was stored yet', async () => {
    expect((await call('/api/snapshot', { token: WRITE })).status).toBe(404)
  })

  it('refuses bodies that are not JSON, not a JGym backup or too large', async () => {
    const raw = (body: string) => call('/api/snapshot', { method: 'PUT', token: WRITE, body })

    expect((await raw('{oops')).status).toBe(400)
    expect((await upload({ sessions: [] })).status).toBe(400)
    expect((await raw(JSON.stringify({ gym_notes: 'x'.repeat(5000) }))).status).toBe(413)
  })
})

describe('backups', () => {
  it('lists stored versions and gives back one by id', async () => {
    await upload(backup)
    const list = (await (await call('/api/backups', { token: READ })).json()) as { id: string }[]

    expect(list).toEqual([
      { id: '2026-11-28T12-00-00-000Z', savedAt: '2026-11-28T12:00:00.000Z', bytes: expect.any(Number) },
    ])
    expect(await (await call(`/api/backups/${list[0].id}`, { token: READ })).json()).toEqual(backup)
    expect((await call('/api/backups/2026-01-01T00-00-00-000Z', { token: READ })).status).toBe(404)
  })
})

describe('status', () => {
  it('tells the app what the server holds', async () => {
    await upload(backup)

    expect(await (await call('/api/status', { token: READ })).json()).toEqual({
      version: 'test',
      lastSyncAt: '2026-11-28T12:00:00.000Z',
      latestBackup: '2026-11-28T12:00:00.000Z',
      sessions: 1,
      exercises: 1,
    })
  })
})

describe('metrics', () => {
  it('serves the Prometheus text format', async () => {
    await upload(backup)
    const res = await call('/metrics', { token: READ })

    expect(res.headers.get('content-type')).toBe('text/plain; version=0.0.4; charset=utf-8')
    const text = await res.text()
    expect(text).toMatch(/^jgym_sessions 1$/m)
    expect(text).toMatch(/^jgym_exercise_pr_weight_kg\{exercise="Bench Press"\} 85$/m)
  })

  it('serves zero sessions before the first sync', async () => {
    expect(await (await call('/metrics', { token: READ })).text()).toMatch(/^jgym_sessions 0$/m)
  })
})

describe('history', () => {
  it('serves sessions, weeks, exercises, body weight and nutrition for Grafana', async () => {
    await upload(backup)
    const get = async (path: string) => (await call(path, { token: READ })).json()

    expect(await get('/api/history/sessions')).toMatchObject([{ label: 'Push', volumeKg: 510 }])
    expect(await get('/api/history/weeks')).toEqual([
      { week: '2026-11-23T00:00:00.000Z', sessions: 1, volumeKg: 510, sets: 1 },
    ])
    expect(await get('/api/history/exercises?exercise=Bench%20Press')).toMatchObject([{ e1rmKg: 102 }])
    expect(await get('/api/history/exercises?exercise=Squat')).toEqual([])
    expect(await get('/api/history/bodyweight')).toEqual([])
    expect(await get('/api/history/nutrition')).toEqual([])
  })
})

describe('records', () => {
  it('serves the PR table per exercise', async () => {
    await upload(backup)

    expect(await (await call('/api/records', { token: READ })).json()).toEqual([
      {
        exercise: 'Bench Press',
        sessions: 1,
        prWeightKg: 85,
        prReps: 6,
        e1rmKg: 102,
        lastTime: '2026-11-24T17:00:00.000Z',
      },
    ])
    expect((await call('/api/records')).status).toBe(401)
  })
})

describe('http', () => {
  it('answers CORS preflight requests so the web app can sync', async () => {
    const res = await call('/api/snapshot', { method: 'OPTIONS' })

    expect(res.status).toBe(204)
    expect(res.headers.get('access-control-allow-origin')).toBe('*')
    expect(res.headers.get('access-control-allow-headers')).toBe('Authorization, Content-Type')
  })

  it('answers unknown paths with 404 and wrong methods with 405', async () => {
    expect((await call('/nope', { token: WRITE })).status).toBe(404)
    expect((await call('/metrics', { method: 'POST', token: WRITE })).status).toBe(405)
  })
})
