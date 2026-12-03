import { Capacitor } from '@capacitor/core'
import { act, renderHook, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useUpdateCheck } from './useUpdateCheck'

vi.stubGlobal('__APP_VERSION__', '1.2.9')

const CHECK_KEY = 'gym_update_last_check'
const CACHE_KEY = 'gym_update_cached'

function newerReleaseFetch() {
  return vi.fn().mockResolvedValue({
    ok: true,
    json: () =>
      Promise.resolve({
        tag_name: 'v2.0.0',
        assets: [{ name: 'app.apk', browser_download_url: 'https://example.com/app.apk' }],
      }),
  })
}

beforeEach(() => {
  localStorage.clear()
  vi.restoreAllMocks()
  vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(true)
})

afterEach(() => {
  localStorage.clear()
})

describe('useUpdateCheck', () => {
  it('clears stale cache when cached version is no longer newer than current', () => {
    localStorage.setItem(CHECK_KEY, String(Date.now()))
    localStorage.setItem(CACHE_KEY, JSON.stringify({ version: 'v1.2.9', url: 'https://example.com/dl' }))

    const { result } = renderHook(() => useUpdateCheck())

    expect(result.current.update).toBeNull()
    expect(localStorage.getItem(CACHE_KEY)).toBeNull()
  })

  it('serves cached update when cached version is still newer', () => {
    localStorage.setItem(CHECK_KEY, String(Date.now()))
    localStorage.setItem(CACHE_KEY, JSON.stringify({ version: 'v2.0.0', url: 'https://example.com/dl' }))

    const { result } = renderHook(() => useUpdateCheck())

    expect(result.current.update).toEqual({ version: 'v2.0.0', url: 'https://example.com/dl' })
  })

  it('fetches from API when cache has expired', async () => {
    const dayAgo = Date.now() - 25 * 60 * 60 * 1000
    localStorage.setItem(CHECK_KEY, String(dayAgo))

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: () =>
          Promise.resolve({
            tag_name: 'v2.0.0',
            assets: [{ name: 'app.apk', browser_download_url: 'https://example.com/app.apk' }],
          }),
      }),
    )

    const { result } = renderHook(() => useUpdateCheck())

    await waitFor(() => {
      expect(result.current.update).toEqual({ version: 'v2.0.0', url: 'https://example.com/app.apk' })
    })
  })

  it('includes the SHA-256 from the GitHub asset digest', async () => {
    const dayAgo = Date.now() - 25 * 60 * 60 * 1000
    localStorage.setItem(CHECK_KEY, String(dayAgo))
    const hex = 'c'.repeat(64)

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: () =>
          Promise.resolve({
            tag_name: 'v2.0.0',
            assets: [{ name: 'app.apk', browser_download_url: 'https://example.com/app.apk', digest: `sha256:${hex}` }],
          }),
      }),
    )

    const { result } = renderHook(() => useUpdateCheck())

    await waitFor(() => {
      expect(result.current.update).toEqual({ version: 'v2.0.0', url: 'https://example.com/app.apk', sha256: hex })
    })
  })

  it('does not show update when API returns same version', async () => {
    const dayAgo = Date.now() - 25 * 60 * 60 * 1000
    localStorage.setItem(CHECK_KEY, String(dayAgo))

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: () =>
          Promise.resolve({
            tag_name: 'v1.2.9',
            assets: [{ name: 'app.apk', browser_download_url: 'https://example.com/app.apk' }],
          }),
      }),
    )

    const { result } = renderHook(() => useUpdateCheck())

    await waitFor(() => {
      expect(fetch).toHaveBeenCalled()
    })
    expect(result.current.update).toBeNull()
  })
})

// Updates ship as APKs for the Android app; the web build is redeployed in place.
describe('useUpdateCheck on the web build', () => {
  beforeEach(() => {
    vi.mocked(Capacitor.isNativePlatform).mockReturnValue(false)
  })

  it('skips the automatic check, so a newer APK is never offered', () => {
    localStorage.setItem(CHECK_KEY, String(Date.now() - 25 * 60 * 60 * 1000))
    const fetchMock = newerReleaseFetch()
    vi.stubGlobal('fetch', fetchMock)

    const { result } = renderHook(() => useUpdateCheck())

    expect(fetchMock).not.toHaveBeenCalled()
    expect(result.current.update).toBeNull()
  })

  it('reports the manual check as up to date without asking GitHub', async () => {
    const fetchMock = newerReleaseFetch()
    vi.stubGlobal('fetch', fetchMock)
    const { result } = renderHook(() => useUpdateCheck())

    let outcome: string | undefined
    await act(async () => {
      outcome = await result.current.checkNow()
    })

    expect(outcome).toBe('latest')
    expect(fetchMock).not.toHaveBeenCalled()
    expect(result.current.update).toBeNull()
  })
})
