import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { HomelabSync } from '../../hooks/useHomelabSync'
import { HomelabSyncSection } from './homelab-sync-section'

const config = { url: 'http://192.168.1.10:8080', token: 'secret-token' }
const status = { version: '2.2.0', lastSyncAt: null, latestBackup: null, sessions: 12, exercises: 30 }

const fakeSync = (overrides: Partial<HomelabSync> = {}): HomelabSync => ({
  config: null,
  state: {},
  syncing: false,
  saveConfig: vi.fn(),
  syncNow: vi.fn(async () => {}),
  checkServer: vi.fn(async () => status),
  downloadBackup: vi.fn(async () => ({})),
  ...overrides,
})

const renderSection = (sync: HomelabSync, onRestore = vi.fn(), demoMode = false) =>
  render(<HomelabSyncSection sync={sync} onRestore={onRestore} demoMode={demoMode} />)

async function fillIn(url: string, token: string) {
  await userEvent.type(screen.getByLabelText('Server URL'), url)
  await userEvent.type(screen.getByLabelText('Server token'), token)
  await userEvent.click(screen.getByRole('button', { name: /connect/i }))
}

describe('HomelabSyncSection setup', () => {
  it('connects once the server answers', async () => {
    const sync = fakeSync()
    renderSection(sync)

    await fillIn('192.168.1.10:8080', 'secret-token')

    expect(sync.checkServer).toHaveBeenCalledWith(config)
    expect(sync.saveConfig).toHaveBeenCalledWith(config)
  })

  it('shows why connecting failed and saves nothing', async () => {
    const sync = fakeSync({ checkServer: vi.fn(async () => Promise.reject(new Error('Wrong token'))) })
    renderSection(sync)

    await fillIn('192.168.1.10:8080', 'nope-nope-nope')

    expect(await screen.findByText('Wrong token')).toBeInTheDocument()
    expect(sync.saveConfig).not.toHaveBeenCalled()
  })

  it('asks for an http(s) address and a token before trying', async () => {
    const sync = fakeSync()
    renderSection(sync)

    await fillIn('ftp://nas', 'secret-token')
    expect(screen.getByText(/enter the server address/i)).toBeInTheDocument()

    await userEvent.clear(screen.getByLabelText('Server URL'))
    await userEvent.clear(screen.getByLabelText('Server token'))
    await fillIn('nas.local:8080', ' ')
    expect(screen.getByText(/enter the token/i)).toBeInTheDocument()
    expect(sync.checkServer).not.toHaveBeenCalled()
  })

  it('warns that plain http sends data and token unencrypted', async () => {
    renderSection(fakeSync())

    await userEvent.type(screen.getByLabelText('Server URL'), 'http://nas.local:8080')

    expect(screen.getByText(/unencrypted/i)).toBeInTheDocument()
  })

  it('is not offered in demo mode', () => {
    renderSection(fakeSync(), vi.fn(), true)

    expect(screen.getByText(/not available in demo mode/i)).toBeInTheDocument()
    expect(screen.queryByLabelText('Server URL')).not.toBeInTheDocument()
  })
})

describe('HomelabSyncSection when connected', () => {
  it('shows the server and the last sync, and syncs on request', async () => {
    const sync = fakeSync({ config, state: { lastSyncAt: '2026-11-28T10:41:00.000Z' } })
    renderSection(sync)

    expect(screen.getByText('http://192.168.1.10:8080')).toBeInTheDocument()
    expect(screen.getByText(/last sync/i)).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: /sync now/i }))
    expect(sync.syncNow).toHaveBeenCalledOnce()
  })

  it('shows why the last sync failed', () => {
    renderSection(fakeSync({ config, state: { lastError: 'Server not reachable' } }))

    expect(screen.getByText(/server not reachable/i)).toBeInTheDocument()
  })

  it('restores the backup from the server by merging or replacing', async () => {
    const backup = { gym_sessions: [{ id: 's1' }, { id: 's2' }] }
    const onRestore = vi.fn()
    renderSection(fakeSync({ config, downloadBackup: vi.fn(async () => backup) }), onRestore)

    await userEvent.click(screen.getByRole('button', { name: /restore from server/i }))
    expect(await screen.findByText(/2 sessions/)).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: /replace/i }))
    expect(onRestore).toHaveBeenCalledWith(backup, 'replace')
  })

  it('disconnects from the server', async () => {
    const sync = fakeSync({ config })
    renderSection(sync)

    await userEvent.click(screen.getByRole('button', { name: /disconnect/i }))

    expect(sync.saveConfig).toHaveBeenCalledWith(null)
  })
})
