import { CapacitorHttp } from '@capacitor/core'
import { describe, expect, it, vi } from 'vitest'
import { syncNow } from './homelabSync'

vi.mock('@capacitor/core', () => ({
  Capacitor: { isNativePlatform: () => true, getPlatform: () => 'android' },
  CapacitorHttp: { request: vi.fn() },
}))

describe('syncNow in the Android app', () => {
  it('sends through native HTTP, which can also reach a plain-http server on the home network', async () => {
    localStorage.setItem('gym_sessions', JSON.stringify([{ id: 's1' }]))
    vi.mocked(CapacitorHttp.request).mockResolvedValue({ status: 200, data: { changed: true }, headers: {}, url: '' })

    const state = await syncNow({ url: 'http://192.168.1.10:8080', token: 'secret-token' })

    expect(CapacitorHttp.request).toHaveBeenCalledWith(
      expect.objectContaining({
        url: 'http://192.168.1.10:8080/api/snapshot',
        method: 'PUT',
        headers: { Authorization: 'Bearer secret-token', 'Content-Type': 'application/json' },
        data: { gym_sessions: [{ id: 's1' }] },
      }),
    )
    expect(state.lastError).toBeUndefined()
  })
})
