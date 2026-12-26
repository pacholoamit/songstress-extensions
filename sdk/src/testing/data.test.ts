import { readFileSync } from 'node:fs'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Place, Song } from '../api/index'
import { HOST_KEY, type HostBridge } from '../host'
import { HOOK_PERMISSIONS } from '../manifest/rules/permissions'
import { createMockHost } from '../testing'
import { storedFileType, uploadFolder } from '../ui/files'
import { uploadedName } from './files'
import { createPlayer, type MockPlayer } from './player'

// The golden tables of API 0.1.14 (testdata/data/), which the apps' tests and
// the server read too: the mock host is held to them here.
const table = <T>(name: string): T => JSON.parse(readFileSync(new URL(`../../testdata/data/${name}`, import.meta.url), 'utf8')) as T

interface PlayerAsk {
  call: string
  args: unknown[]
  /** When, after the person's press (or the first ask, with none), the ask is made. */
  atMs?: number
  /** How many times it is made at that moment (once, left out). */
  times?: number
}
interface PlayerCase extends PlayerAsk {
  name: string
  player?: Partial<MockPlayer> & { empty?: boolean; queuedMore?: number }
  pressedMsAgo?: number
  before?: PlayerAsk[]
  follows?: boolean
  jam?: boolean
  elsewhere?: boolean
  error?: string
  then?: { queue?: string[]; song?: string; positionS?: number; playing?: boolean; shuffle?: boolean; repeat?: string; volume?: number }
}
const players = table<{ queue: Song[]; library: Song[]; player: MockPlayer & { index: number }; cases: PlayerCase[] }>('player-state.json')

describe('the player, asked (testdata/data/player-state.json)', () => {
  afterEach(() => vi.useRealTimers())

  it.each(players.cases)('$name', async (c) => {
    // The clock the asks are made by: the press at its start, each ask
    // before the case's own at its atMs, the case's own pressedMsAgo after it.
    vi.useFakeTimers({ now: new Date('2026-11-30T10:00:00Z') })
    const start = Date.now()
    const { empty, queuedMore = 0, ...seeded } = c.player ?? {}
    // queuedMore: that many songs still to come after the queue's own, q1 to qN.
    const more = Array.from({ length: queuedMore }, (_, at) => ({ id: `q${at + 1}`, title: `Queued ${at + 1}`, artist: 'Nils' }))
    const player = createPlayer({
      ...players.player,
      ...seeded,
      queue: empty ? [] : [...players.queue, ...more],
      library: players.library,
      follows: c.follows,
      jam: c.jam,
      elsewhere: c.elsewhere,
    })
    if (c.pressedMsAgo !== undefined) player.press()
    const ask = (a: PlayerAsk) => (player.answers[a.call] as (...args: unknown[]) => unknown)(...a.args)
    for (const before of c.before ?? []) {
      vi.setSystemTime(start + (before.atMs ?? 0))
      for (let time = 0; time < (before.times ?? 1); time++) ask(before)
    }
    vi.setSystemTime(start + (c.pressedMsAgo ?? 0))
    if (c.error) {
      expect(() => ask(c)).toThrow(expect.objectContaining({ code: c.error }))
      return
    }
    ask(c)
    expect(player.state()).toMatchObject(c.then ?? {})
  })
})

describe("the kit's player beyond the table", () => {
  it('starts with the song named at startIndex, whatever unknown ids came before it', () => {
    const player = createPlayer({ library: players.library })
    ;(player.answers['player.playSongs'] as (ids: string[], o: { startIndex: number }) => void)(['nope', 's6', 's7'], { startIndex: 2 })
    expect(player.state()).toMatchObject({ queue: ['s6', 's7'], song: 's7' })
    expect(() => (player.answers['player.playSongs'] as (ids: string[], o: { startIndex: number }) => void)(['nope'], { startIndex: 1 })).toThrow(
      expect.objectContaining({ code: 'invalid' }),
    )
  })
})

describe("the kit's lists in an app", () => {
  it('are twenty at once, then four a second, as an app paces them: the next waits its quarter of one', async () => {
    vi.useFakeTimers()
    const host = createMockHost({ side: 'client', library: { songs: [{ id: 's1', title: 'A', artist: 'B' }] } })
    try {
      const { songstress } = await import('../client')
      for (let i = 0; i < 20; i++) await songstress.library.listSongs()
      const lyrics = vi.fn()
      const asked = songstress.library.getLyrics('s1').then(lyrics)
      await vi.advanceTimersByTimeAsync(249)
      expect(lyrics).not.toHaveBeenCalled()
      await vi.advanceTimersByTimeAsync(1)
      await asked
      expect(lyrics).toHaveBeenCalledTimes(1)
    } finally {
      host.remove()
      vi.useRealTimers()
    }
  })
})

const places = table<{ cases: { app: string; path: string; place: Place }[] }>('places.json')
const SCREENS = ['home', 'search', 'library', 'playlists', 'stats', 'nowPlaying', 'settings', 'other']
const KINDS = ['song', 'album', 'artist', 'playlist', 'genre']

describe("onNavigate's places (testdata/data/places.json)", () => {
  it.each(places.cases)('$app $path', ({ place }) => {
    // Every place the apps tell is one of the three shapes of Place, and
    // never what a person typed.
    const keys = Object.keys(place).sort().join(',')
    if ('screen' in place) expect([keys, SCREENS.includes(place.screen)]).toEqual(['screen', true])
    else if ('page' in place) expect(keys).toBe('page')
    else expect([keys, KINDS.includes(place.library), place.id.length > 0]).toEqual(['id,library', true, true])
  })
})

describe("the app's events (testdata/data/events.json)", () => {
  it('paces every new client hook, and only those', () => {
    const { paces } = table<{ paces: Record<string, unknown> }>('events.json')
    const before = ['onPlay', 'onPause', 'onTrackChange', 'onSeek', 'onVolumeChange', 'onQueueChange', 'onProgress', 'onMessage']
    expect(Object.keys(paces).sort()).toEqual(Object.keys(HOOK_PERMISSIONS.client).filter((hook) => !before.includes(hook)).sort())
  })
})

describe("the mock host's emit, for each of 0.1.14's client hooks", () => {
  const events = table<{ queue: Song[]; transitions: { told: [string, unknown[]][] }[] }>('events.json')
  const song = events.queue[0] as Song
  const songOf = (arg: unknown) => events.queue.find((queued) => queued.id === arg) ?? arg
  // Each new hook told as an app tells it: the golden transitions' own, and
  // one of every other with arguments of its types.
  const told: [string, unknown[]][] = [
    ...events.transitions.flatMap((transition) => transition.told).map(([hook, args]): [string, unknown[]] => [hook, args.map(songOf)]),
    ['onLyricsLine', [{ index: 0, text: 'First line', startS: 1.5 }, song]],
    ['onNavigate', [places.cases[0]?.place]],
    ['onAppearanceChange', [{ scheme: 'dark', theme: 'songstress' }]],
    ['onVisibilityChange', [false]],
    ['onConnectionChange', [true]],
    ['onFavorite', [{ type: 'song', song }, { userId: 'ana', favorite: true, at: '2026-11-29T10:00:00Z' }]],
  ]

  it('hands each listener what the app told', async () => {
    const hooks = [...new Set(told.map(([hook]) => hook))]
    const host = createMockHost({ side: 'client', manifest: { hooks: { client: hooks }, permissions: { 'listening.read': { reason: 'Hear it.' } } } })
    try {
      const { songstress } = await import('../client')
      const heard: [string, unknown[]][] = []
      for (const hook of hooks) {
        ;(songstress.hooks as unknown as Record<string, (listener: (...args: unknown[]) => void) => void>)[hook]?.((...args) => void heard.push([hook, args]))
      }
      for (const [hook, args] of told) await (host.emit as (hook: string, ...args: unknown[]) => Promise<void>)(hook, ...args)
      expect(heard).toEqual(told)
      expect(hooks.filter((hook) => hook in HOOK_PERMISSIONS.client).length).toBe(hooks.length)
    } finally {
      host.remove()
    }
  })
})

const files = table<{
  names: { name: string; type: string | null }[]
  folders: { folder: string; kept: string | null }[]
  picked: { folder: string; picked: string; kept: string }[]
}>('files.json')

describe("the files' names (testdata/data/files.json)", () => {
  it.each(files.names)('$name is $type', ({ name, type }) => expect(storedFileType(name)).toBe(type))
  it.each(files.folders)('folder $folder', ({ folder, kept }) => expect(uploadFolder(folder)).toBe(kept))
  it.each(files.picked)('picked $picked', ({ folder, picked, kept }) => expect(uploadedName(folder, picked)).toBe(kept))
})

const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52, 0, 0, 0, 8, 0, 0, 0, 6])

describe('the mock host’s files', () => {
  it('keeps a file of what its name says, in its part, and refuses anything else', async () => {
    const host = createMockHost()
    try {
      const { songstress } = await import('../server')
      await expect(songstress.storage.files.write('pets/pet.png', { text: '<svg/>' }, { userId: 'ana' })).rejects.toMatchObject({ code: 'invalid' })
      await expect(songstress.storage.files.write('notes.json', { text: '{ no' }, { everyone: true })).rejects.toMatchObject({ code: 'invalid' })
      // Content that is no object (a string passed by mistake) is invalid, as the server answers it, never a TypeError.
      for (const content of ['{"a":1}', 1, true]) {
        await expect(songstress.storage.files.write('notes.json', content as never, { everyone: true })).rejects.toMatchObject({ code: 'invalid' })
      }
      const kept = await songstress.storage.files.write('notes.json', { text: '{"a":1}' }, { userId: 'ana' })
      expect(kept).toMatchObject({ name: 'notes.json', type: 'application/json' })
      expect(await songstress.storage.files.list('', { userId: 'bo' })).toEqual([])
      expect(await songstress.storage.files.list('', { everyone: true })).toEqual([])
      expect(await songstress.storage.files.read('notes.json', { userId: 'ana' })).toMatchObject({ text: '{"a":1}' })
      await expect(songstress.storage.files.write('big.txt', { text: 'x'.repeat((512 << 10) + 1) }, { everyone: true })).rejects.toMatchObject({ code: 'limit-exceeded' })
      expect(host.files('ana').map((file) => file.name)).toEqual(['notes.json'])
    } finally {
      host.remove()
    }
  })

  it("names the extension's own part in words, as the server does: no member, or an empty one, is refused", async () => {
    const host = createMockHost()
    try {
      const { songstress } = await import('../server')
      const asked = [undefined, {}, { userId: '' }, { everyone: false }, { everyone: true, userId: 'ana' }] as unknown as { everyone: true }[]
      for (const who of asked) {
        await expect(songstress.storage.files.write('pets/secret.json', { text: '{}' }, who)).rejects.toMatchObject({ code: 'invalid' })
      }
      await songstress.storage.files.write('pets/default.json', { text: '{}' }, { everyone: true })
      expect(host.files('').map((file) => file.name)).toEqual(['pets/default.json'])
      expect(host.files('ana')).toEqual([])
    } finally {
      host.remove()
    }
  })

  it('holds the writes from code to a minute\'s in a part, as the server does', async () => {
    const host = createMockHost()
    try {
      const { songstress } = await import('../server')
      for (let i = 0; i < 300; i++) await songstress.storage.files.write('n.txt', { text: String(i) }, { userId: 'ana' })
      await expect(songstress.storage.files.write('n.txt', { text: 'past' }, { userId: 'ana' })).rejects.toMatchObject({ code: 'limit-exceeded' })
      await expect(songstress.storage.files.delete('n.txt', { userId: 'ana' })).rejects.toMatchObject({ code: 'limit-exceeded' })
      await songstress.storage.files.write('n.txt', { text: 'theirs' }, { userId: 'bo' })
    } finally {
      host.remove()
    }
  })

  it("in an app, keeps the member's own and names no other part", async () => {
    const host = createMockHost({ side: 'client' })
    try {
      const { songstress } = await import('../client')
      await songstress.storage.files.write('mine.json', { text: '{}' })
      expect(host.files().map((file) => file.name)).toEqual(['mine.json'])
      const named = songstress.storage.files as unknown as { list(prefix: string, who: unknown): Promise<unknown> }
      await expect(named.list('', { everyone: true })).rejects.toMatchObject({ code: 'invalid' })
    } finally {
      host.remove()
    }
  })

  it("carries out an upload: the picked files in the person's part, then the command with them", async () => {
    const host = createMockHost()
    try {
      const { songstress } = await import('../server')
      const told: unknown[] = []
      songstress.commands.register('add-pet', async (input, context) => {
        told.push({ input, source: context.source, answer: context.answer, files: context.files?.map((file) => [file.name, file.width]) })
      })
      await host.upload('add-pet', [{ name: 'Prince.PNG', data: PNG }, { name: 'pet.json', data: '{"id":"prince"}' }], { folder: 'pets', input: { from: 'page' } })
      expect(told).toEqual([
        { input: { from: 'page' }, source: 'upload', answer: ['pets/prince.png', 'pets/pet.json'], files: [['pets/prince.png', 8], ['pets/pet.json', undefined]] },
      ])
      // One refused keeps none of the upload, and an upload to no command keeps nothing.
      await expect(host.upload('add-pet', [{ name: 'ok.json', data: '{}' }, { name: 'fake.png', data: 'not a png' }])).rejects.toMatchObject({ code: 'invalid' })
      await expect(host.upload('no-such-command', [{ name: 'ok.json', data: '{}' }])).rejects.toThrow()
      expect(host.files().map((file) => file.name)).toEqual(['pets/prince.png', 'pets/pet.json'])
    } finally {
      host.remove()
    }
  })
})

describe('the mock host’s library', () => {
  const library = {
    songs: [
      { id: 's1', title: 'Blue in Green', artist: 'Miles Davis' },
      { id: 's2', title: 'So What', artist: 'Miles Davis' },
    ],
    playlists: [
      { id: 'p1', name: 'Mine', ownerId: 'ana', songIds: ['s1'] },
      { id: 'p2', name: 'Theirs', ownerId: 'bo', public: true, songIds: [] },
      { id: 'p3', name: 'Jazz', smart: true, public: true },
    ],
    yes: { ana: ['library.write' as const, 'listening.read' as const] },
    dailyAdds: 2,
  }

  it("changes a member's own playlists in their name alone, with their yes", async () => {
    const host = createMockHost({ library })
    try {
      const { songstress } = await import('../server')
      const edit = await songstress.library.addToPlaylist('p1', ['s2', 'nope'], { userId: 'ana' })
      expect(edit).toMatchObject({ songs: 1, missing: ['nope'], playlist: { id: 'p1', songCount: 2 } })
      await expect(songstress.library.addToPlaylist('p2', ['s2'], { userId: 'ana' })).rejects.toMatchObject({ code: 'invalid' })
      await expect(songstress.library.deletePlaylist('p3', { userId: 'ana' })).rejects.toMatchObject({ code: 'invalid' })
      await expect(songstress.library.setFavorite([{ type: 'song', id: 's1' }], true, { userId: 'bo' })).rejects.toMatchObject({ code: 'permission-denied' })
      await songstress.library.setFavorite([{ type: 'song', id: 's1' }], true, { userId: 'ana' })
      expect(host.library.favorites).toEqual({ ana: ['song:s1'] })
      await expect(songstress.listening.history({ userId: 'ana' })).rejects.toMatchObject({ code: 'permission-denied' })
    } finally {
      host.remove()
    }
  })

  it('lists, in an app, the playlists of the member signed in beside the public ones', async () => {
    const host = createMockHost({ side: 'client', library: { ...library, playlists: [...library.playlists, { id: 'p4', name: 'Own', ownerId: 'member', songIds: [] }], yes: undefined } })
    try {
      const { songstress } = await import('../client')
      const page = await songstress.library.listPlaylists()
      expect(page.items.map((playlist) => playlist.id).sort()).toEqual(['p2', 'p3', 'p4'])
    } finally {
      host.remove()
    }
  })

  it("asks for songs in a member's name to the extension's own limit: two asks a minute, each song held to its shape", async () => {
    const host = createMockHost({ library: { ...library, yes: { ana: ['library.acquire' as const] }, dailyAdds: undefined } })
    try {
      const { songstress } = await import('../server')
      const song = { title: 'So What', artist: 'Miles Davis' }
      await expect(songstress.library.acquire([{ ...song, isrc: 'not one' }], { userId: 'ana' })).rejects.toMatchObject({ code: 'invalid' })
      await expect(songstress.library.acquire([{ ...song, title: 'So What\nand more' }], { userId: 'ana' })).rejects.toMatchObject({ code: 'invalid' })
      await songstress.library.acquire([song], { userId: 'ana' })
      await songstress.library.acquire([song], { userId: 'ana' })
      await expect(songstress.library.acquire([song], { userId: 'ana' })).rejects.toMatchObject({ code: 'limit-exceeded' })
    } finally {
      host.remove()
    }
  })

  it("asks for songs in a member's name, to their daily limit", async () => {
    const host = createMockHost({ library: { ...library, yes: { ana: ['library.acquire' as const] } } })
    try {
      const { songstress } = await import('../server')
      const wanted = [{ title: 'So What', artist: 'Miles Davis' }]
      expect(await songstress.library.acquire([...wanted, ...wanted], { userId: 'ana' })).toEqual({ jobId: 'mock-job-1' })
      await expect(songstress.library.acquire(wanted, { userId: 'ana' })).rejects.toMatchObject({ code: 'limit-exceeded' })
      expect(host.library.asked).toHaveLength(1)
    } finally {
      host.remove()
    }
  })
})

describe('a write sent again, by its id (API 0.1.18)', () => {
  it('is applied once while it is its sender’s newest; a lower number is no write sent again, and is refused and kept nowhere, as a server refuses it', async () => {
    const host = createMockHost({ side: 'client' })
    try {
      const bridge = (globalThis as unknown as Record<symbol, HostBridge>)[HOST_KEY]!
      const patch = (change: object, sequence: number, sender = 'pagestore-1') => Promise.resolve().then(() => bridge.call('storage.patch', ['prefs', change, undefined, { sender, sequence }]))
      await patch({ pet: 'reyna' }, 1)
      const { revision } = (await patch({ pet: 'edward' }, 2)) as { revision: number }
      expect(await patch({ pet: 'edward' }, 2)).toEqual({ written: true, value: { pet: 'edward' }, revision, repeated: true })
      await expect(patch({ size: 'large' }, 1)).rejects.toMatchObject({ code: 'failed', message: expect.stringContaining('under a new sender') })
      expect(await patch({ size: 'large' }, 1, 'pagestore-2')).toMatchObject({ value: { pet: 'edward', size: 'large' } })
    } finally {
      host.remove()
    }
  })
})
