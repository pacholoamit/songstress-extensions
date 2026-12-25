import { afterEach, describe, expect, it } from 'vitest'
import { ProviderFailure, type ProviderContext, type ScrobblePlay } from '../api/providers'
import { songstress as server } from '../server'
import { createMockHost, type MockHost, type MockManifest } from '../testing'

// A source on the mock host. Without a manifest, `host.provider` hands back
// what the code registered, as 0.1.16 did. With one, it is asked as the
// server asks it (apps/pocketbase/internal/extensions/providers.go: Provide,
// askable): refused in the server's words where the declaration does not
// offer it, its limit held as the server holds it; what the source throws
// passes through as thrown either way, and the defaults stay permissive.

let host: MockHost | undefined
afterEach(() => {
  host?.remove()
  host = undefined
})

const PROVIDERS = { providers: { reason: 'Answer beside Songstress’s own.' } }
const LISTENING = { 'listening.read': { reason: 'Hear what you play.' } }
const SONG = { title: 'So What', artist: 'Miles Davis' }
const PLAY: ScrobblePlay = { song: { id: 's1', title: 'So What', artist: 'Miles Davis' }, userId: 'ana', playedAt: '2026-12-11T10:00:00Z' }
const TRACK = { id: '1', title: 'So What', artists: ['Miles Davis'] }
const MILES = { name: 'Miles Davis', songs: [], releases: [], isrcs: [] }

/** A manifest that declares these sources, by kind. */
const declaring = (providers: Record<string, readonly object[]>, more: Partial<MockManifest> = {}): MockManifest => ({
  name: 'Tunes',
  permissions: PROVIDERS,
  contributes: { providers },
  ...more,
})

describe('a source without a manifest: as 0.1.16 handed it back', () => {
  it('is what the code registered, its methods called as they are, sync answers sync', () => {
    host = createMockHost()
    const told: unknown[] = []
    const registered = { find: (_song: unknown, context?: unknown) => (told.push(context), { status: 'none' as const }), label: 'kept' }
    server.providers.lyrics.register('other', registered)
    const asked = host.provider('lyrics', 'other')
    expect(asked).toBe(registered)
    expect((asked.find as (song: unknown) => unknown)(SONG)).toEqual({ status: 'none' })
    expect(told).toEqual([undefined])
  })

  it('a 0.1.16 test reads the source’s own failure, as thrown', async () => {
    host = createMockHost()
    server.providers.lyrics.register('words', {
      find: async () => {
        throw new ProviderFailure('rate-limited', { message: 'slow down', retryAfterS: 60 })
      },
    })
    await expect(host.provider('lyrics', 'words').find(SONG, {})).rejects.toBeInstanceOf(ProviderFailure)
    await expect(host.provider('lyrics', 'words').find(SONG, {})).rejects.toMatchObject({ code: 'rate-limited', retryAfterS: 60 })
  })

  it('a similarArtists limit passes as given, and the answer as it is', async () => {
    host = createMockHost()
    const artists = Array.from({ length: 60 }, (_, at) => ({ id: `a${at}`, name: `Artist ${at}` }))
    server.providers.artistInfo.register('info', { similarArtists: (_artist, limit) => artists.slice(0, Math.max(limit, 60)) })
    expect(await host.provider('artistInfo', 'info').similarArtists!(MILES, 0, {})).toHaveLength(60)
  })
})

describe('a source with a manifest: asked as the server asks it', () => {
  it('a source the manifest does not declare is refused in the server’s words, and never asked', async () => {
    host = createMockHost({ manifest: declaring({ lyrics: [{ id: 'words' }] }) })
    let asked = 0
    server.providers.lyrics.register('other', { find: () => (asked++, { status: 'none' }) })
    await expect(host.provider('lyrics', 'other').find(SONG, {})).rejects.toMatchObject({ code: 'no-source', message: 'Tunes has no source "other".' })
    expect(asked).toBe(0)
  })

  it('a kind or a method its declaration does not offer is refused, under the source’s own name when it gives one', async () => {
    host = createMockHost({ manifest: declaring({ search: [{ id: 'tunes', name: 'Tunes Catalog', types: ['track'] }], lookup: [{ id: 'tunes', types: ['track'] }] }) })
    server.providers.lyrics.register('tunes', { find: () => ({ status: 'none' }) })
    server.providers.lookup.register('tunes', { track: () => null, album: () => null })
    // A refusal is a rejection, a sync method's too: the server never answers at once.
    await expect(host.provider('lyrics', 'tunes').find(SONG, {})).rejects.toMatchObject({ code: 'not-offered', message: 'Tunes Catalog does not offer lyrics.find.' })
    await expect(host.provider('lookup', 'tunes').album!('a1', {})).rejects.toThrow('Tunes Catalog does not offer lookup.album.')
    expect(await host.provider('lookup', 'tunes').track!('t1', {})).toBeNull()
  })

  it('what an offered method answers comes back as it answered: sync stays sync, its context {} when the test gives none', () => {
    host = createMockHost({ manifest: declaring({ lyrics: [{ id: 'words' }] }) })
    const told: unknown[] = []
    server.providers.lyrics.register('words', { find: (_song, context) => (told.push(context), { status: 'none' }) })
    expect((host.provider('lyrics', 'words').find as (song: unknown) => unknown)(SONG)).toEqual({ status: 'none' })
    expect(host.provider('lyrics', 'words').find(SONG, { userId: 'ana' })).toEqual({ status: 'none' })
    expect(told).toEqual([{}, { userId: 'ana' }])
  })

  it('what the source throws passes through as thrown: its ProviderFailure, a bug’s TypeError with its stack', async () => {
    host = createMockHost({ manifest: declaring({ lyrics: [{ id: 'words' }, { id: 'buggy' }] }) })
    const failure = new ProviderFailure('not-configured', { message: 'no key' })
    const bug = new TypeError('lines is undefined')
    server.providers.lyrics.register('words', {
      find: async () => {
        throw failure
      },
    })
    server.providers.lyrics.register('buggy', {
      find: () => {
        throw bug
      },
    })
    await expect(host.provider('lyrics', 'words').find(SONG, {})).rejects.toBeInstanceOf(ProviderFailure)
    await expect(host.provider('lyrics', 'words').find(SONG, {})).rejects.toBe(failure)
    expect(() => host?.provider('lyrics', 'buggy').find(SONG, {})).toThrow(bug)
  })

  it('a play provider plays until the admin turns it off (host.setPlay), and again once on', async () => {
    host = createMockHost({ manifest: declaring({ play: [{ id: 'tunes' }], search: [{ id: 'other', types: ['track'] }] }) })
    server.providers.play.register('tunes', { resolve: () => ({ url: 'https://tunes.example/1.mp3', container: 'mp3' }) })
    expect(await host.provider('play', 'tunes').resolve(TRACK, {})).toEqual({ url: 'https://tunes.example/1.mp3', container: 'mp3' })
    host.setPlay('tunes', false)
    await expect(host.provider('play', 'tunes').resolve(TRACK, {})).rejects.toMatchObject({ code: 'not-offered', message: 'Playing from Tunes is switched off.' })
    host.setPlay('tunes', true)
    expect(await host.provider('play', 'tunes').resolve(TRACK, {})).not.toBeNull()
    expect(() => host?.setPlay('other', false)).toThrow('Tunes has no play provider "other".')
  })

  it('a scrobble is asked for a member who said yes, as every member has unless the test names their yeses', async () => {
    const scrobbles = declaring({ scrobble: [{ id: 'log' }] }, { permissions: { ...PROVIDERS, ...LISTENING } })
    const heard: (string | undefined)[] = []
    const register = () => server.providers.scrobble.register('log', { scrobble: (_play, context: ProviderContext) => void heard.push(context.userId) })
    host = createMockHost({ manifest: scrobbles })
    register()
    await host.provider('scrobble', 'log').scrobble(PLAY, {})
    await host.provider('scrobble', 'log').scrobble(PLAY, { userId: 'ben' })
    host.remove()
    host = createMockHost({ manifest: scrobbles, library: { yes: { ana: ['listening.read'], ben: [] } } })
    register()
    await host.provider('scrobble', 'log').scrobble(PLAY, { userId: 'ana' })
    await expect(host.provider('scrobble', 'log').scrobble({ ...PLAY, userId: 'ben' }, {})).rejects.toMatchObject({ code: 'not-offered', message: "Tunes may not hear this member's plays." })
    expect(heard).toEqual([undefined, 'ben', 'ana'])
  })

  it('a scrobble source whose manifest does not ask for listening.read hears no one', async () => {
    host = createMockHost({ manifest: declaring({ scrobble: [{ id: 'log' }] }) })
    server.providers.scrobble.register('log', { scrobble: () => undefined })
    await expect(host.provider('scrobble', 'log').scrobble(PLAY, { userId: 'ana' })).rejects.toThrow("Tunes may not hear this member's plays.")
  })

  it('a similarArtists limit is held to 1 to 50 as the server holds it, and the answer cut to it', async () => {
    host = createMockHost({ manifest: declaring({ artistInfo: [{ id: 'info', supports: ['similar'] }, { id: 'sync', supports: ['similar'] }, { id: 'thenable', supports: ['similar'] }] }) })
    const limits: number[] = []
    const artists = Array.from({ length: 60 }, (_, at) => ({ id: `a${at}`, name: `Artist ${at}` }))
    server.providers.artistInfo.register('info', { similarArtists: async (_artist, limit) => (limits.push(limit), artists) })
    server.providers.artistInfo.register('sync', { similarArtists: () => artists })
    server.providers.artistInfo.register('thenable', { similarArtists: () => ({ then: (done: (list: unknown) => void) => done(artists) }) as never })
    const similar = host.provider('artistInfo', 'info').similarArtists!
    expect(await similar(MILES, 3, {})).toHaveLength(3)
    expect(await similar(MILES, 0, {})).toHaveLength(50)
    expect(limits).toEqual([3, 50])
    expect(host.provider('artistInfo', 'sync').similarArtists!(MILES, 2, {})).toHaveLength(2)
    expect(await host.provider('artistInfo', 'thenable').similarArtists!(MILES, 4, {})).toHaveLength(4)
  })

  it('keeps the registered object’s own fields, and registered() hands back the object itself', () => {
    host = createMockHost({ manifest: declaring({ lyrics: [{ id: 'words' }] }) })
    const registered = { find: () => ({ status: 'none' as const }), label: 'kept' }
    server.providers.lyrics.register('words', registered)
    const asked = host.provider('lyrics', 'words')
    expect(Object.keys(asked).sort()).toEqual(['find', 'label'])
    expect((asked as unknown as { label: string }).label).toBe('kept')
    expect(host.registered('providers.lyrics.register', 'words')).toBe(registered)
  })
})
