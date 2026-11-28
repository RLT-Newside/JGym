import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  checkServer,
  downloadBackup,
  loadSyncConfig,
  loadSyncState,
  normalizeServerUrl,
  saveSyncConfig,
  syncNow,
} from './homelabSync'

const config = { url: 'http://nas.local:8080', token: 'secret-token' }
const fetchMock = vi.fn()
const reply = (status: number, body: unknown) => ({ status, ok: status < 300, text: async () => JSON.stringify(body) })

beforeEach(() => {
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

describe('normalizeServerUrl', () => {
  it('trims, drops the trailing slash and assumes http without a scheme', () => {
    expect(normalizeServerUrl(' http://nas.local:8080/ ')).toBe('http://nas.local:8080')
    expect(normalizeServerUrl('192.168.1.10:8080')).toBe('http://192.168.1.10:8080')
    expect(normalizeServerUrl('https://home.example/jgym/')).toBe('https://home.example/jgym')
  })

  it('rejects what is no http(s) address', () => {
    expect(normalizeServerUrl('')).toBeNull()
    expect(normalizeServerUrl('ftp://nas.local')).toBeNull()
    expect(normalizeServerUrl('http://')).toBeNull()
  })
})

describe('sync settings', () => {
  it('keeps the server address and token until disconnected', () => {
    saveSyncConfig(config)
    expect(loadSyncConfig()).toEqual(config)

    saveSyncConfig(null)
    expect(loadSyncConfig()).toBeNull()
  })
})

describe('syncNow', () => {
  beforeEach(() => {
    localStorage.setItem('gym_sessions', JSON.stringify([{ id: 's1' }]))
    saveSyncConfig(config)
  })

  it('sends the backup with the token, but not the sync settings themselves', async () => {
    fetchMock.mockResolvedValue(reply(200, { changed: true }))

    const state = await syncNow(config)

    expect(fetchMock).toHaveBeenCalledOnce()
    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe('http://nas.local:8080/api/snapshot')
    expect(init).toMatchObject({
      method: 'PUT',
      headers: { Authorization: 'Bearer secret-token', 'Content-Type': 'application/json' },
    })
    expect(JSON.parse(init.body)).toEqual({ gym_sessions: [{ id: 's1' }] })
    expect(state.lastSyncAt).toBeDefined()
    expect(state.lastError).toBeUndefined()
    expect(loadSyncState()).toEqual(state)
  })

  it('sends unchanged data again only after an hour, or when asked to', async () => {
    vi.useFakeTimers({ now: new Date('2026-11-28T10:00:00.000Z'), toFake: ['Date'] })
    fetchMock.mockResolvedValue(reply(200, { changed: true }))
    await syncNow(config)

    vi.setSystemTime(new Date('2026-11-28T10:30:00.000Z'))
    await syncNow(config)
    expect(fetchMock).toHaveBeenCalledTimes(1)

    await syncNow(config, { force: true })
    expect(fetchMock).toHaveBeenCalledTimes(2)

    vi.setSystemTime(new Date('2026-11-28T12:00:00.000Z'))
    await syncNow(config)
    expect(fetchMock).toHaveBeenCalledTimes(3)
  })

  it('sends right away when the data changed', async () => {
    fetchMock.mockResolvedValue(reply(200, { changed: true }))
    await syncNow(config)

    localStorage.setItem('gym_sessions', JSON.stringify([{ id: 's1' }, { id: 's2' }]))
    await syncNow(config)

    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('notes when the server cannot be reached, e.g. away from home', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'))

    const state = await syncNow(config)

    expect(state).toEqual({ lastError: 'Server not reachable' })
  })

  it('explains a refused token', async () => {
    fetchMock.mockResolvedValue(reply(401, { error: 'missing or wrong token' }))
    expect((await syncNow(config)).lastError).toBe('Wrong token')

    fetchMock.mockResolvedValue(reply(403, { error: 'this token can only read' }))
    expect((await syncNow(config)).lastError).toBe('This token can only read: use JGYM_TOKEN')
  })
})

describe('checkServer', () => {
  it('asks the server what it holds', async () => {
    const status = { version: '2.2.0', lastSyncAt: null, latestBackup: null, sessions: 0, exercises: 0 }
    fetchMock.mockResolvedValue(reply(200, status))

    expect(await checkServer(config)).toEqual(status)
    expect(fetchMock.mock.calls[0][0]).toBe('http://nas.local:8080/api/status')
  })

  it('says when the address is not a JGym sync server', async () => {
    fetchMock.mockResolvedValue(reply(404, {}))
    await expect(checkServer(config)).rejects.toThrow('Not a JGym sync server at this address')

    fetchMock.mockResolvedValue(reply(200, '<html>router login</html>'))
    await expect(checkServer(config)).rejects.toThrow('Not a JGym sync server at this address')
  })
})

describe('downloadBackup', () => {
  it('gets the latest backup from the server', async () => {
    fetchMock.mockResolvedValue(reply(200, { gym_sessions: [] }))
    expect(await downloadBackup(config)).toEqual({ gym_sessions: [] })
  })

  it('says when the server has no backup yet', async () => {
    fetchMock.mockResolvedValue(reply(404, { error: 'no backup stored yet' }))
    await expect(downloadBackup(config)).rejects.toThrow('No backup on the server yet')
  })
})
