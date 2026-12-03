import { describe, expect, it } from 'vitest'
import { isNewer, versionFromRemoteTags } from './version'

// `git ls-remote --tags` prints "<sha>\trefs/tags/<name>" per tag, sorted by name.
// An annotated tag adds a "<name>^{}" line with the commit it points at.
const TAGGED = '0f9ff17b434a4d10cb9eb726fdf583fb600ac322'
const OLDER = 'fe7453c4b4beff99f91179dd2cc6e2bae3cb3dc6'
const UNTAGGED = '52cfef40b4bc6edfbbc450b58ca27fe87694f760'

describe('versionFromRemoteTags', () => {
  it('returns the tag on the built commit, even when newer tags exist', () => {
    const tags = `${OLDER}\trefs/tags/v1.9.4\n${TAGGED}\trefs/tags/v2.1.1`
    expect(versionFromRemoteTags(tags, OLDER)).toBe('1.9.4')
  })

  it('falls back to the newest release when the commit has no tag', () => {
    const tags = `${OLDER}\trefs/tags/v1.9.4\n${TAGGED}\trefs/tags/v2.1.1`
    expect(versionFromRemoteTags(tags, UNTAGGED)).toBe('2.1.1')
  })

  it('compares versions numerically, not in the listing order', () => {
    const tags = `${TAGGED}\trefs/tags/v1.10.0\n${OLDER}\trefs/tags/v1.9.4`
    expect(versionFromRemoteTags(tags, UNTAGGED)).toBe('1.10.0')
  })

  it('ignores tags that are not plain release versions', () => {
    const tags = `${TAGGED}\trefs/tags/beta\n${OLDER}\trefs/tags/v2.1.1\n${UNTAGGED}\trefs/tags/v2.2.0-rc1`
    expect(versionFromRemoteTags(tags, UNTAGGED)).toBe('2.1.1')
  })

  it('matches an annotated tag through the commit on its peeled line', () => {
    const tags = [
      `${'1'.repeat(40)}\trefs/tags/v0.1.0`,
      `${OLDER}\trefs/tags/v0.1.0^{}`,
      `${TAGGED}\trefs/tags/v2.1.1`,
    ].join('\n')
    expect(versionFromRemoteTags(tags, OLDER)).toBe('0.1.0')
  })

  it('returns null when the remote has no release tags', () => {
    expect(versionFromRemoteTags('', UNTAGGED)).toBeNull()
    expect(versionFromRemoteTags(`${TAGGED}\trefs/tags/beta`, UNTAGGED)).toBeNull()
  })
})

describe('isNewer', () => {
  it('detects a higher major/minor/patch', () => {
    expect(isNewer('1.2.4', '1.2.3')).toBe(true)
    expect(isNewer('1.3.0', '1.2.9')).toBe(true)
    expect(isNewer('2.0.0', '1.9.9')).toBe(true)
  })

  it('returns false for equal versions', () => {
    expect(isNewer('1.2.3', '1.2.3')).toBe(false)
  })

  it('returns false for older versions', () => {
    expect(isNewer('1.2.2', '1.2.3')).toBe(false)
    expect(isNewer('1.0.0', '2.0.0')).toBe(false)
  })

  it('tolerates a leading v prefix', () => {
    expect(isNewer('v1.2.4', '1.2.3')).toBe(true)
    expect(isNewer('v1.2.3', 'v1.2.3')).toBe(false)
  })

  it('handles differing segment counts', () => {
    expect(isNewer('1.2', '1.2.0')).toBe(false)
    expect(isNewer('1.2.1', '1.2')).toBe(true)
  })

  it('returns false on non-numeric garbage', () => {
    expect(isNewer('abc', '1.0.0')).toBe(false)
  })
})
