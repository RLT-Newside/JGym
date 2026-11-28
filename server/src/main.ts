// Copyright (C) 2024-2026 Justin Marty (RLT-Newside). Licensed under GPL-3.0.
// Entry point of the JGym homelab sync server: `node server/src/main.ts` (Node 22.18 or newer).
import { createServer } from 'node:http'
import { createApp } from './app.ts'
import { parseConfig, type ServerConfig } from './config.ts'
import { SnapshotStore } from './store.ts'

let config: ServerConfig
try {
  config = parseConfig(process.env)
} catch (error) {
  console.error(`jgym-sync: ${(error as Error).message}`)
  process.exit(1)
}

const server = createServer(
  createApp({
    store: new SnapshotStore(config.dataDir, config.keepBackups),
    token: config.token,
    readToken: config.readToken,
    maxBodyBytes: config.maxBodyBytes,
    version: config.version,
  }),
)

server.listen(config.port, () => {
  console.log(`jgym-sync ${config.version} listening on port ${config.port}, data in ${config.dataDir}`)
})

for (const signal of ['SIGTERM', 'SIGINT'] as const) {
  process.on(signal, () => server.close(() => process.exit(0)))
}
