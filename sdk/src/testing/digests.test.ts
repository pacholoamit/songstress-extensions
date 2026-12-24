import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { createMockHost } from '../testing'
import { hmacSha256, sha256 } from './digests'

interface Digests {
  sha256: { data: string; hex: string }[]
  hmacSha256: { key: string | { hex: string } | { base64: string }; data: string; hex: string }[]
}

// The answers every host gives, the server's too (host/digests_test.go reads the same file).
const DIGESTS = JSON.parse(readFileSync(new URL('../../testdata/digests.json', import.meta.url), 'utf8')) as Digests

describe('the digests a request may carry', () => {
  it.each(DIGESTS.sha256)('net.sha256 of $data', async ({ data, hex }) => {
    expect(await sha256(data)).toBe(hex)
  })

  it.each(DIGESTS.hmacSha256)('net.hmacSha256 of $data under $key', async ({ key, data, hex }) => {
    expect(await hmacSha256(key, data)).toBe(hex)
  })

  it('refuses what is no text, and text past its limit, as the server does', async () => {
    await expect(sha256(1)).rejects.toMatchObject({ code: 'invalid' })
    await expect(hmacSha256('k', null)).rejects.toMatchObject({ code: 'invalid' })
    await expect(hmacSha256('', 'data')).rejects.toMatchObject({ code: 'invalid' })
    await expect(sha256('x'.repeat((1 << 20) + 1))).rejects.toMatchObject({ code: 'limit-exceeded' })
    await expect(hmacSha256('k'.repeat((4 << 10) + 1), 'data')).rejects.toMatchObject({ code: 'limit-exceeded' })
  })

  it('is answered by the mock host for server code, with no permission', async () => {
    const host = createMockHost({ side: 'server' })
    try {
      const { songstress } = await import('../server')
      expect(await songstress.net.sha256('abc')).toBe(DIGESTS.sha256[1]?.hex)
      expect(await songstress.net.hmacSha256('Jefe', 'what do ya want for nothing?')).toBe(DIGESTS.hmacSha256.find((c) => c.key === 'Jefe')?.hex)
      // A key of bytes, given as hex.
      expect(await songstress.net.hmacSha256({ hex: '0b'.repeat(20) }, 'Hi There')).toBe(DIGESTS.hmacSha256[0]?.hex)
      await expect(songstress.net.hmacSha256({ hex: 'zz' }, 'data')).rejects.toMatchObject({ code: 'invalid' })
      // Base64 read as strictly as the server reads it: no other alphabet, its padding.
      for (const base64 of ['not base64!', 'CwsLCwsLCwsLCwsLCwsLCwsLCws', 'CwsL-wsLCwsLCwsLCwsLCwsLCws=']) {
        await expect(songstress.net.hmacSha256({ base64 }, 'data')).rejects.toMatchObject({ code: 'invalid' })
      }
      expect(await songstress.net.hmacSha256({ hex: '0b'.repeat(20), base64: null } as unknown as { hex: string }, 'Hi There')).toBe(DIGESTS.hmacSha256[0]?.hex)
    } finally {
      host.remove()
    }
  })
})
