import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { SnapshotStore } from './store.ts'

let dir: string

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'jgym-store-'))
})

afterEach(async () => {
  await rm(dir, { recursive: true, force: true })
})

const at = (iso: string) => new Date(iso)
const first = { gym_sessions: [{ id: 's1' }] }
const second = { gym_sessions: [{ id: 's1' }, { id: 's2' }] }

describe('SnapshotStore', () => {
  it('starts empty', async () => {
    const store = new SnapshotStore(dir, 5)

    expect(await store.latest()).toBeNull()
    expect(await store.list()).toEqual([])
    expect(await store.lastSyncAt()).toBeNull()
  })

  it('keeps what was saved as the latest version', async () => {
    const store = new SnapshotStore(dir, 5)

    const { version, changed } = await store.save(first, at('2026-11-28T10:41:36.000Z'))

    expect(changed).toBe(true)
    expect(version).toMatchObject({ id: '2026-11-28T10-41-36-000Z', savedAt: '2026-11-28T10:41:36.000Z' })
    expect(await store.latest()).toEqual({ snapshot: first, version: expect.objectContaining({ id: version.id }) })
  })

  it('adds no version when the data did not change, but notes the sync', async () => {
    const store = new SnapshotStore(dir, 5)
    await store.save(first, at('2026-11-28T10:00:00.000Z'))

    const { changed } = await store.save({ ...first }, at('2026-11-28T11:00:00.000Z'))

    expect(changed).toBe(false)
    expect(await store.list()).toHaveLength(1)
    expect(await store.lastSyncAt()).toEqual(at('2026-11-28T11:00:00.000Z'))
  })

  it('treats the same data in another key order as unchanged', async () => {
    const store = new SnapshotStore(dir, 5)
    await store.save({ gym_a: 1, gym_b: 2 }, at('2026-11-28T10:00:00.000Z'))

    expect((await store.save({ gym_b: 2, gym_a: 1 }, at('2026-11-28T11:00:00.000Z'))).changed).toBe(false)
  })

  it('lists versions newest first and keeps only the newest ones', async () => {
    const store = new SnapshotStore(dir, 2)
    await store.save(first, at('2026-11-26T10:00:00.000Z'))
    await store.save(second, at('2026-11-27T10:00:00.000Z'))
    await store.save(first, at('2026-11-28T10:00:00.000Z'))

    const ids = (await store.list()).map((v) => v.id)

    expect(ids).toEqual(['2026-11-28T10-00-00-000Z', '2026-11-27T10-00-00-000Z'])
    expect((await store.latest())?.snapshot).toEqual(first)
  })

  it('gives back an older version by its id', async () => {
    const store = new SnapshotStore(dir, 5)
    const { version } = await store.save(first, at('2026-11-27T10:00:00.000Z'))
    await store.save(second, at('2026-11-28T10:00:00.000Z'))

    expect(await store.get(version.id)).toEqual(first)
  })

  it('refuses ids that are not version ids', async () => {
    const store = new SnapshotStore(dir, 5)
    await store.save(first, at('2026-11-27T10:00:00.000Z'))

    expect(await store.get('../../etc/passwd')).toBeNull()
    expect(await store.get('2026-01-01T00-00-00-000Z')).toBeNull()
  })

  it('finds the versions again after a restart', async () => {
    await new SnapshotStore(dir, 5).save(second, at('2026-11-28T10:00:00.000Z'))

    const restarted = new SnapshotStore(dir, 5)

    expect((await restarted.latest())?.snapshot).toEqual(second)
    expect(await restarted.lastSyncAt()).toEqual(at('2026-11-28T10:00:00.000Z'))
  })
})
