import { readFileSync } from 'node:fs'
import { afterEach, describe, expect, it } from 'vitest'
import type { CommandContext, MenuLocation, PermissionName, Side } from '../api/index'
import { songstress as client } from '../client'
import { songstress as server } from '../server'
import { createMockHost, type MockHost, type MockHostOptions } from '../testing'

// What a menu hands the command picked from it, as a server and an app hand it: testdata/data/menu-picks.json, case by
// case, on either side.

interface Picked {
  location: MenuLocation
  opened: 'song' | 'album' | 'artist' | 'playlist' | 'genre' | 'overlay' | null
  playlist?: 'own' | "another's" | 'shared'
  permissions: PermissionName[]
  yes: PermissionName[]
  gets: string
  kind: CommandContext['kind'] | null
}

const { cases } = JSON.parse(readFileSync(new URL('../../testdata/data/menu-picks.json', import.meta.url), 'utf8')) as { cases: Picked[] }

const WHOSE = { public: { ownerId: 'someone', public: true }, own: { ownerId: 'member' }, "another's": { ownerId: 'someone' }, shared: { public: false } }

const inputOf = ({ opened, playlist }: Picked) =>
  opened === null
    ? undefined
    : {
        song: { id: 's1', title: 'So What', artist: 'Miles Davis' },
        album: { id: 'al1', name: 'Kind of Blue', artist: 'Miles Davis' },
        artist: { id: 'ar1', name: 'Miles Davis' },
        playlist: { id: 'p1', name: 'Late', ...WHOSE[playlist ?? 'public'] },
        genre: { name: 'Jazz' },
        overlay: { overlay: 'pet' },
      }[opened]

/** How much of it the command is handed: it whole, one part of it alone, or nothing. */
function shapeOf(input: unknown): string {
  const parts = Object.keys((input as object | null) ?? {})
  return parts.length > 1 ? 'whole' : (parts[0] ?? 'nothing')
}

let host: MockHost | undefined
afterEach(() => {
  host?.remove()
  host = undefined
})

/** A host whose one command keeps what it was handed. */
function picking(side: Side, permissions: readonly PermissionName[], yes: PermissionName[], more: Pick<MockHostOptions, 'granted' | 'versions'> = {}) {
  host = createMockHost({ side, manifest: { permissions: Object.fromEntries(permissions.map((name) => [name, {}])) }, library: { yes: { member: yes } }, ...more })
  const handed: { input: unknown; context: CommandContext }[] = []
  const { commands } = side === 'server' ? server : client
  commands.register('go', (input, context) => void handed.push({ input, context }))
  return { host, handed }
}

describe('what a menu hands its command (testdata/data/menu-picks.json)', () => {
  it.each(cases.flatMap((each) => (['server', 'client'] as const).map((side) => [side, JSON.stringify(each), each] as const)))('%s: %s', async (side, _name, each) => {
    const { host, handed } = picking(side, each.permissions, each.yes)
    await host.run('go', inputOf(each), { source: 'menu', location: each.location, ...(each.location === 'search/result' && each.kind ? { kind: each.kind } : {}) })
    expect(shapeOf(handed[0]?.input)).toBe(each.gets)
    expect(handed[0]?.context.kind ?? null).toBe(each.kind)
  })

  it('goes by what the admin granted, and leaves a run that names no menu as the test gave it', async () => {
    const song = { id: 's1', title: 'So What', artist: 'Miles Davis' }
    const { host, handed } = picking('server', ['library.read'], [], { granted: [] })
    await host.run('go', song, { location: 'song/context' })
    await host.run('go', song)
    expect(handed.map(({ input, context }) => [input, context.kind])).toEqual([[{ id: 's1' }, 'song'], [song, undefined]])
  })

  it.each([
    ['server', { server: '0.1.17' }, 'whole'],
    ['client', { app: '0.1.17' }, 'id'],
  ] as const)('names no kind on a %s before 0.1.18, and hands a playlist as that one did', async (side, versions, gets) => {
    const { host, handed } = picking(side, ['library.read'], [], { versions })
    const playlist = { id: 'p1', name: 'Late', public: true }
    await host.run('go', playlist, { location: 'playlist/context' })
    await host.run('go', playlist, { location: 'search/result', kind: 'playlist' })
    expect(handed.map(({ input }) => shapeOf(input))).toEqual([gets, gets])
    for (const { context } of handed) expect(context).not.toHaveProperty('kind')
  })
})
