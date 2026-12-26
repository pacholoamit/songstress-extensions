import { readFileSync } from 'node:fs'
import { afterEach, describe, expect, it } from 'vitest'
import type { JsonValue } from '../api/index'
import { songstress as client } from '../client'
import { songstress as server } from '../server'
import { createMockHost, type MockHost } from '../testing'

// What an extension's store takes, as a server holds it (testdata/data/storage-caps.json).

interface Case {
  readonly name: string
  readonly from: 'app' | 'server'
  readonly held: readonly { readonly part: Part; readonly keys: number; readonly bytes: number }[]
  readonly write: { readonly part: Part; readonly key: number; readonly value: number; readonly over?: number; readonly wide?: true; readonly secret?: true }
  readonly refused: { readonly code: string; readonly message: string } | null
}

type Part = 'own' | 'member' | 'other'

const table = JSON.parse(readFileSync(new URL('../../testdata/data/storage-caps.json', import.meta.url), 'utf8')) as { readonly cases: readonly Case[] }

/** Text that takes so many bytes, in characters of one byte or of two. */
const ofBytes = (bytes: number, wide?: boolean) => (wide ? 'é'.repeat(bytes / 2) : 'k'.repeat(bytes))

/** A value whose JSON takes so many bytes. */
const asWritten = (bytes: number, wide?: boolean): JsonValue => (bytes === 1 ? 1 : ofBytes(bytes - 2, wide))

/** The sizes of `keys` values that take `bytes` together. */
const shares = (keys: number, bytes: number) => Array.from({ length: keys }, (_, at) => Math.floor(bytes / keys) + (at < bytes % keys ? 1 : 0))

let host: MockHost
afterEach(() => host.remove())

/** The server's write into a part: the mock of an app is told of it as one made elsewhere. */
async function keep(from: Case['from'], part: Part, key: string, value: JsonValue): Promise<void> {
  if (from === 'app') await host.setStored(key, value, { missed: true })
  else if (part === 'own') await server.storage.set(key, value)
  else await server.storage.set(key, value, { userId: part })
}

async function write({ from, write: { part, key, value, wide, secret } }: Case): Promise<unknown> {
  const args = [ofBytes(key, wide), asWritten(value, wide)] as const
  if (from === 'app') return client.storage.set(...args)
  if (secret) return server.secrets.set(args[0], String(args[1]))
  return part === 'own' ? server.storage.set(...args) : server.storage.set(...args, { userId: part })
}

// The mock of an app holds one part, the member's own who uses it.
const inTheMock = table.cases.filter((c) => c.from === 'server' || c.held.every((held) => held.part === 'member'))

describe('what an extension’s store takes, as on a server', () => {
  it.each(inTheMock.map((c) => [c.name, c] as const))('%s', async (_, c) => {
    host = createMockHost({ side: c.from === 'app' ? 'client' : 'server' })
    for (const { part, keys, bytes } of c.held) {
      for (const [at, size] of shares(keys, bytes).entries()) {
        const key = `${part[0]}${at}`
        await keep(c.from, part, key, asWritten(size - key.length))
      }
    }
    const { over, part, key, wide } = c.write
    if (over !== undefined) await keep(c.from, part, ofBytes(key, wide), asWritten(over - key))
    const refusal = await write(c).then(
      () => null,
      (error: { code: string; message: string }) => ({ code: error.code, message: error.message }),
    )
    expect(refusal).toEqual(c.refused)
  })

  it('says nothing more of a part once its keys are deleted', async () => {
    host = createMockHost({ side: 'client' })
    const megabyte = shares(8, 1024 * 1024).map((size, at) => [`k${at}`, asWritten(size - 2)] as const)
    for (const [key, value] of megabyte) await client.storage.set(key, value)
    await expect(client.storage.set('one', 1)).rejects.toMatchObject({ code: 'limit-exceeded' })
    await client.storage.delete('k0')
    await expect(client.storage.set('one', 1)).resolves.toBeDefined()
  })

  it('holds a patch to the size of what it makes', async () => {
    host = createMockHost({ side: 'client' })
    await client.storage.set('prefs', { a: 'x'.repeat(200_000) })
    await expect(client.storage.patch('prefs', { b: 'x'.repeat(100_000) })).rejects.toMatchObject({ code: 'limit-exceeded', message: 'a value is 262144 bytes at most; this one is 300015' })
    expect(await client.storage.keys()).toEqual(['prefs'])
  })
})
