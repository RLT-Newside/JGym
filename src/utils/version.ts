// Copyright (C) 2024-2026 Justin Marty (RLT-Newside). Licensed under GPL-3.0.

// Returns true if `a` is strictly newer than `b`. Semver, leading "v" tolerated.
export function isNewer(a: string, b: string): boolean {
  const pa = a.replace(/^v/, '').split('.').map(Number)
  const pb = b.replace(/^v/, '').split('.').map(Number)
  const len = Math.max(pa.length, pb.length)
  for (let i = 0; i < len; i++) {
    const x = pa[i] ?? 0
    const y = pb[i] ?? 0
    if (Number.isNaN(x) || Number.isNaN(y)) return false
    if (x !== y) return x > y
  }
  return false
}

const RELEASE_TAG = /^refs\/tags\/v?(\d+\.\d+\.\d+)(\^\{\})?$/

// Picks the version for `commit` from `git ls-remote --tags` output: the release tag
// on that commit if it has one, else the newest release. Annotated tags are matched
// through their peeled `^{}` line, which carries the tagged commit.
export function versionFromRemoteTags(lsRemote: string, commit: string): string | null {
  let onCommit: string | null = null
  let newest: string | null = null
  for (const line of lsRemote.split('\n')) {
    const [sha, ref] = line.trim().split('\t')
    const version = ref?.match(RELEASE_TAG)?.[1]
    if (!sha || !version) continue
    if (sha === commit && (!onCommit || isNewer(version, onCommit))) onCommit = version
    if (!newest || isNewer(version, newest)) newest = version
  }
  return onCommit ?? newest
}
