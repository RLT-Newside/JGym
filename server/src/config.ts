// Copyright (C) 2024-2026 Justin Marty (RLT-Newside). Licensed under GPL-3.0.

export interface ServerConfig {
  port: number
  dataDir: string
  token: string
  readToken?: string
  keepBackups: number
  maxBodyBytes: number
  version: string
}

const MIN_TOKEN_LENGTH = 16

function positive(env: Record<string, string | undefined>, name: string, fallback: number, integer = true) {
  const raw = env[name]
  if (raw === undefined || raw === '') return fallback
  const value = Number(raw)
  if (!Number.isFinite(value) || value <= 0 || (integer && !Number.isInteger(value))) {
    throw new Error(`${name} must be a positive ${integer ? 'whole ' : ''}number, got "${raw}"`)
  }
  return value
}

function token(env: Record<string, string | undefined>, name: string): string | undefined {
  const value = env[name]?.trim()
  if (!value) return undefined
  if (value.length < MIN_TOKEN_LENGTH) {
    throw new Error(`${name} must be at least ${MIN_TOKEN_LENGTH} characters, e.g. from \`openssl rand -hex 32\``)
  }
  return value
}

/** Reads the server settings from environment variables; throws with a readable message when one is wrong. */
export function parseConfig(env: Record<string, string | undefined>): ServerConfig {
  const writeToken = token(env, 'JGYM_TOKEN')
  if (!writeToken) throw new Error('JGYM_TOKEN is not set: give it a long random value, e.g. `openssl rand -hex 32`')
  const readToken = token(env, 'JGYM_READ_TOKEN')
  if (readToken === writeToken) throw new Error('JGYM_READ_TOKEN must differ from JGYM_TOKEN')
  const port = positive(env, 'PORT', 8080)
  if (port > 65535) throw new Error(`PORT must be at most 65535, got "${env.PORT}"`)

  return {
    port,
    dataDir: env.DATA_DIR || '/data',
    token: writeToken,
    readToken,
    keepBackups: positive(env, 'KEEP_BACKUPS', 30),
    maxBodyBytes: Math.round(positive(env, 'MAX_BODY_MB', 50, false) * 1024 * 1024),
    version: env.JGYM_VERSION || 'dev',
  }
}
