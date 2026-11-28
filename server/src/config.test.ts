import { describe, expect, it } from 'vitest'
import { parseConfig } from './config.ts'

const TOKEN = 'a'.repeat(32)

describe('parseConfig', () => {
  it('uses defaults for everything but the token', () => {
    expect(parseConfig({ JGYM_TOKEN: TOKEN })).toEqual({
      port: 8080,
      dataDir: '/data',
      token: TOKEN,
      readToken: undefined,
      keepBackups: 30,
      maxBodyBytes: 50 * 1024 * 1024,
      version: 'dev',
    })
  })

  it('reads every setting from the environment', () => {
    expect(
      parseConfig({
        JGYM_TOKEN: TOKEN,
        JGYM_READ_TOKEN: 'b'.repeat(32),
        PORT: '9100',
        DATA_DIR: '/srv/jgym',
        KEEP_BACKUPS: '7',
        MAX_BODY_MB: '5',
        JGYM_VERSION: '2.2.0',
      }),
    ).toEqual({
      port: 9100,
      dataDir: '/srv/jgym',
      token: TOKEN,
      readToken: 'b'.repeat(32),
      keepBackups: 7,
      maxBodyBytes: 5 * 1024 * 1024,
      version: '2.2.0',
    })
  })

  it('refuses to start without a long enough token', () => {
    expect(() => parseConfig({})).toThrow(/JGYM_TOKEN/)
    expect(() => parseConfig({ JGYM_TOKEN: 'short' })).toThrow(/at least 16/)
  })

  it('refuses a read token that is the write token', () => {
    expect(() => parseConfig({ JGYM_TOKEN: TOKEN, JGYM_READ_TOKEN: TOKEN })).toThrow(/JGYM_READ_TOKEN/)
  })

  it('refuses numbers that make no sense', () => {
    expect(() => parseConfig({ JGYM_TOKEN: TOKEN, PORT: 'http' })).toThrow(/PORT/)
    expect(() => parseConfig({ JGYM_TOKEN: TOKEN, KEEP_BACKUPS: '0' })).toThrow(/KEEP_BACKUPS/)
  })
})
