import { readFileSync } from 'node:fs'
import { afterEach, describe, expect, it } from 'vitest'
import type { JobRun, RouteRequest, Side } from '../api/index'
import { songstress as client } from '../client'
import { songstress as server } from '../server'
import { createMockHost, type MockHost, type MockHostOptions } from '../testing'

// What code reads where there is nothing to read, as on a server and in an app (testdata/data/missing-reads.json).

interface Case {
  readonly name: string
  readonly side: Side | 'both'
  readonly before?: readonly (readonly unknown[])[]
  readonly call: readonly unknown[]
  readonly field?: string
  readonly reads: string
  readonly olderServer?: string
  readonly olderApp?: string
}

const table = JSON.parse(readFileSync(new URL('../../testdata/data/missing-reads.json', import.meta.url), 'utf8')) as {
  readonly manifest: { readonly permissions: object; readonly contributes: { readonly commands: readonly { readonly id: string }[] } }
  readonly saved: Record<string, string>
  readonly cases: readonly Case[]
  readonly handed: readonly { readonly name: string; readonly side: Side; readonly handler: string; readonly reads: string }[]
}

/** The reads of the library and the members that a test answers itself: the mock host says so. */
const YOURS_TO_ANSWER = new Set(['library.getSong', 'library.getAlbum', 'library.getArtist', 'library.getPlaylist', 'users.get'])

const API = { client, server } as const
const kind = (value: unknown): string => (value === undefined ? 'undefined' : value === null ? 'null' : 'a value')

let host: MockHost
afterEach(() => host.remove())

/** The extension of the table on a mock host, its commands registered. */
function playing(side: Side, versions?: MockHostOptions['versions']): MockHost {
  host = createMockHost({ side, manifest: table.manifest, settings: table.saved, library: { songs: [{ id: 's1', title: 'So What', artist: 'Miles Davis' }] }, versions })
  for (const { id } of table.manifest.contributes.commands) {
    API[side].commands.register(id, (): { value?: null } => (id === 'blank' || id === 'empty' ? { value: null } : {}))
  }
  return host
}

/** Asks a member of the SDK by its full name, as code does. */
const ask = async (side: Side, [member, ...args]: readonly unknown[]): Promise<unknown> => {
  const given = args.map((arg) => (arg === '$song' ? 's1' : arg !== null && typeof arg === 'object' && 'userId' in arg ? { userId: 'member' } : arg))
  const path = String(member).split('.')
  const call = path.reduce<unknown>((at, name) => (at as Record<string, unknown>)[name], API[side]) as (...args: unknown[]) => Promise<unknown>
  return call(...given)
}

async function read(side: Side, c: Case): Promise<string> {
  for (const before of c.before ?? []) await ask(side, before)
  const answer = await ask(side, c.call)
  return kind(c.field === undefined ? answer : (answer as Record<string, unknown>)[c.field])
}

const casesOf = (side: Side, has: (c: Case) => unknown = () => true) => table.cases.filter((c) => (c.side === side || c.side === 'both') && has(c))
const answersItself = (c: Case): boolean => !YOURS_TO_ANSWER.has(String(c.call[0]))

describe.each(['server', 'client'] as const)('what the %s entry reads where there is nothing to read', (side) => {
  it.each(casesOf(side, answersItself))('$name', async (c) => {
    playing(side)
    expect(await read(side, c)).toBe(c.reads)
  })
})

describe('before API 0.1.18', () => {
  it.each(casesOf('server', answersItself))('the server entry read a null for both: $name', async (c) => {
    playing('server', { server: '0.1.17' })
    // A field is left out of its answer there too.
    expect(await read('server', c)).toBe(c.field === undefined ? 'null' : c.reads)
  })

  it.each(casesOf('client', (c) => c.olderServer))('an app on such a server: $name', async (c) => {
    playing('client', { server: '0.1.17' })
    expect(await read('client', c)).toBe(c.olderServer)
  })

  it.each(casesOf('client', (c) => c.olderApp))('such an app: $name', async (c) => {
    playing('client', { app: '0.1.17' })
    expect(await read('client', c)).toBe(c.olderApp)
  })
})

describe('what a handler is handed when nothing was given', () => {
  const reads = (side: Side, handler: string) => table.handed.find((h) => h.side === side && h.handler === handler)?.reads

  it('a command: a null, on both sides', async () => {
    const seen: string[] = []
    for (const side of ['server', 'client'] as const) {
      const made = playing(side)
      API[side].commands.register('handed', (input) => void seen.push(kind(input)))
      await made.run('handed')
      if (side === 'client') await client.commands.execute('handed')
      host.remove()
    }
    expect(seen).toEqual([reads('server', 'command'), reads('client', 'command'), reads('client', 'command')])
  })

  it('a run and a request: undefined', async () => {
    const seen: string[] = []
    const made = playing('server')
    server.jobs.register('sync', (run: JobRun) => void seen.push(kind(run.input)))
    server.routes.register('ping', (request: RouteRequest) => {
      seen.push(kind(request.body))
      return { status: 204 }
    })
    await made.runJob('sync')
    await made.request('ping')
    expect(seen).toEqual([reads('server', 'job'), reads('server', 'route')])
  })
})
