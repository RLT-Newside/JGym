// Copyright (C) 2024-2026 Justin Marty (RLT-Newside). Licensed under GPL-3.0.
import { mkdir, readdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { Snapshot } from './data.ts'

/** One stored backup. */
export interface BackupVersion {
  id: string
  savedAt: string
  bytes: number
}

// A version id is its save time, made safe for file names: 2026-11-28T10-41-36-000Z.
const ID_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2}-\d{3}Z$/
const idOf = (date: Date) => date.toISOString().replace(/[:.]/g, '-')
const savedAtOf = (id: string) => `${id.slice(0, 13)}:${id.slice(14, 16)}:${id.slice(17, 19)}.${id.slice(20)}`

// The app writes its storage keys in no fixed order; sorting them makes equal data compare equal.
const canonical = (snapshot: Snapshot) =>
  JSON.stringify(Object.fromEntries(Object.entries(snapshot).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))))

const isMissing = (error: unknown) => (error as NodeJS.ErrnoException).code === 'ENOENT'

async function writeAtomic(path: string, content: string) {
  await writeFile(`${path}.tmp`, content, 'utf8')
  await rename(`${path}.tmp`, path)
}

/**
 * Backups on disk: one JSON file per version under `backups/`, newest last by name. A save
 * only adds a version when the data changed; every save notes the sync time.
 */
export class SnapshotStore {
  private readonly backups: string
  private readonly syncFile: string
  private readonly keep: number
  private cache: { id: string; snapshot: Snapshot } | null = null

  constructor(dir: string, keep: number) {
    this.backups = join(dir, 'backups')
    this.syncFile = join(dir, 'last-sync.txt')
    this.keep = Math.max(1, keep)
  }

  async save(snapshot: Snapshot, now = new Date()): Promise<{ version: BackupVersion; changed: boolean }> {
    await mkdir(this.backups, { recursive: true })
    await writeAtomic(this.syncFile, now.toISOString())
    const json = canonical(snapshot)
    const ids = await this.ids()
    const latestId = ids.at(-1)
    if (latestId && (await readFile(this.file(latestId), 'utf8')) === json) {
      return { version: await this.version(latestId), changed: false }
    }
    // A clock that went back must not file the new data behind the old.
    const id = latestId && idOf(now) <= latestId ? idOf(new Date(Date.parse(savedAtOf(latestId)) + 1)) : idOf(now)
    await writeAtomic(this.file(id), json)
    this.cache = { id, snapshot: JSON.parse(json) }
    const all = [...ids, id]
    for (const old of all.slice(0, Math.max(0, all.length - this.keep))) await rm(this.file(old), { force: true })
    return { version: await this.version(id), changed: true }
  }

  async latest(): Promise<{ snapshot: Snapshot; version: BackupVersion } | null> {
    const id = (await this.ids()).at(-1)
    if (!id) return null
    if (this.cache?.id !== id) this.cache = { id, snapshot: JSON.parse(await readFile(this.file(id), 'utf8')) }
    return { snapshot: this.cache.snapshot, version: await this.version(id) }
  }

  /** Stored versions, newest first. */
  async list(): Promise<BackupVersion[]> {
    return Promise.all((await this.ids()).reverse().map((id) => this.version(id)))
  }

  async get(id: string): Promise<Snapshot | null> {
    if (!ID_PATTERN.test(id)) return null
    try {
      return JSON.parse(await readFile(this.file(id), 'utf8'))
    } catch (error) {
      if (isMissing(error)) return null
      throw error
    }
  }

  async lastSyncAt(): Promise<Date | null> {
    try {
      const date = new Date((await readFile(this.syncFile, 'utf8')).trim())
      return Number.isNaN(date.getTime()) ? null : date
    } catch (error) {
      if (isMissing(error)) return null
      throw error
    }
  }

  private file(id: string) {
    return join(this.backups, `${id}.json`)
  }

  private async version(id: string): Promise<BackupVersion> {
    const { size } = await stat(this.file(id))
    return { id, savedAt: savedAtOf(id), bytes: size }
  }

  private async ids(): Promise<string[]> {
    try {
      const names = await readdir(this.backups)
      return names
        .filter((name) => name.endsWith('.json'))
        .map((name) => name.slice(0, -'.json'.length))
        .filter((id) => ID_PATTERN.test(id))
        .sort()
    } catch (error) {
      if (isMissing(error)) return []
      throw error
    }
  }
}
