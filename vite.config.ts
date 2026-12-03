import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { execFileSync } from 'child_process'
import { versionFromRemoteTags } from './src/utils/version'

function git(...args: string[]): string {
  return execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 15_000 }).trim()
}

// Vercel's clone has no tags, so there the version comes from the remote's tags.
// CI pushes a release tag only after its own build, so a push-triggered build of a
// release commit shows the previous release until the next deploy.
function remoteTagVersion(): string | null {
  const { VERCEL_GIT_REPO_OWNER: owner, VERCEL_GIT_REPO_SLUG: slug, VERCEL_GIT_COMMIT_SHA: sha } = process.env
  const remote = owner && slug ? `https://github.com/${owner}/${slug}.git` : 'origin'
  return versionFromRemoteTags(git('ls-remote', '--tags', remote), sha || git('rev-parse', 'HEAD'))
}

function getAppVersion(): string {
  if (process.env.APP_VERSION) return process.env.APP_VERSION.replace(/^v/, '')
  try {
    return git('describe', '--tags', '--abbrev=0').replace(/^v/, '')
  } catch {
    // No tags in this clone: ask the remote.
  }
  try {
    const version = remoteTagVersion()
    if (version) {
      console.info(`App version ${version}, from the remote's tags`)
      return version
    }
  } catch (e) {
    console.warn(`App version unknown, could not read the remote's tags: ${(e as Error).message}`)
  }
  return '0.0.0'
}

export default defineConfig({
  plugins: [react(), tailwindcss()],
  base: './',
  build: {
    outDir: 'dist',
  },
  define: {
    __APP_VERSION__: JSON.stringify(getAppVersion()),
  },
})
