import { afterEach, describe, expect, it } from 'vitest'
import type { ListPage } from '../api/index'
import { createMockHost, type MockHost, type MockHostOptions } from '../testing'

// The server's reads of the library, answered by the mock from what the test seeded, as the server answers them
// (apps/pocketbase/internal/extensions/callbacks.go, callbacks_reads.go): an item by its id, an album's and a
// playlist's songs, a search, the members, and every option a list takes.

let host: MockHost | undefined

afterEach(() => {
  host?.remove()
  host = undefined
})

async function server(library: MockHostOptions['library'], more: Omit<MockHostOptions, 'library'> = {}) {
  host = createMockHost({ library, ...more })
  return (await import('../server')).songstress
}

const ids = (items: readonly { id: string }[] | ListPage<{ id: string }>) => ('items' in items ? items.items : items).map((item) => item.id)

describe('the mock server’s reads of one item, a search and the members', () => {
  const library: MockHostOptions['library'] = {
    songs: [
      { id: 's2', title: 'Blue in Green', artist: 'Miles Davis', album: 'Kind of Blue', albumId: 'al1', track: 3 },
      { id: 's1', title: 'So What', artist: 'Miles Davis', album: 'Kind of Blue', albumId: 'al1', track: 1 },
      { id: 's3', title: 'Naïma', artist: 'John Coltrane', album: 'Giant Steps', albumId: 'al2' },
    ],
    albums: [
      { id: 'al1', name: 'Kind of Blue', artist: 'Miles Davis' },
      { id: 'al2', name: 'Giant Steps', artist: 'John Coltrane' },
    ],
    artists: [
      { id: 'ar1', name: 'Miles Davis' },
      { id: 'ar2', name: 'John Coltrane' },
    ],
    playlists: [
      { id: 'p1', name: 'Late', public: true, songIds: ['s3', 'gone', 's1'] },
      { id: 'p2', name: 'Mine', ownerId: 'ana', songIds: ['s2'] },
      { id: 'p3', name: 'Theirs', ownerId: 'bo', songIds: ['s1'] },
      { id: 'p4', name: 'Fresh', smart: true, songIds: ['s2'] },
    ],
    yes: { ana: ['listening.playlists'], bo: ['listening.read'] },
    users: [
      { id: 'bo', name: 'Reyna' },
      { id: 'ana', name: 'Ana' },
    ],
  }

  it('answers an item by its id, null when the library has none, and refuses an id that is no text', async () => {
    const songstress = await server(library, { player: { library: [{ id: 'q1', title: 'Queued', artist: 'Someone' }] } })
    expect(await songstress.library.getSong('s1')).toMatchObject({ title: 'So What' })
    expect(await songstress.library.getSong('q1')).toMatchObject({ title: 'Queued' })
    expect(await songstress.library.getAlbum('al2')).toMatchObject({ name: 'Giant Steps' })
    expect(await songstress.library.getArtist('ar1')).toMatchObject({ name: 'Miles Davis' })
    for (const missing of [songstress.library.getSong('nope'), songstress.library.getAlbum('ar1'), songstress.library.getArtist('al1')]) expect(await missing).toBeNull()
    await expect(songstress.library.getSong('')).rejects.toMatchObject({ code: 'invalid', message: 'an id is text' })
    await expect(songstress.library.getArtist(7 as never)).rejects.toMatchObject({ code: 'invalid' })
    expect(ids(await songstress.library.getAlbumSongs('al1'))).toEqual(['s1', 's2'])
    expect(await songstress.library.getAlbumSongs('none')).toEqual([])
  })

  it('reads a playlist as the server does: a public one, or the member’s own once they said yes to their playlists', async () => {
    const songstress = await server(library)
    expect(await songstress.library.getPlaylist('p1')).toEqual({ id: 'p1', name: 'Late', public: true })
    expect(ids(await songstress.library.getPlaylistSongs('p1'))).toEqual(['s3', 's1'])
    expect(await songstress.library.getPlaylist('p2')).toBeNull()
    expect(await songstress.library.getPlaylist('p2', { userId: 'ana' })).toMatchObject({ name: 'Mine' })
    expect(ids(await songstress.library.getPlaylistSongs('p2', { userId: 'ana' }))).toEqual(['s2'])
    // A yes to their plays is no yes to their playlists; another's is read for no one.
    expect(await songstress.library.getPlaylist('p3', { userId: 'bo' })).toBeNull()
    expect(await songstress.library.getPlaylistSongs('p3', { userId: 'bo' })).toEqual([])
    expect(await songstress.library.getPlaylist('p2', { userId: 'bo' })).toBeNull()
    expect(await songstress.library.getPlaylist('none')).toBeNull()
    await expect(songstress.library.getPlaylist('p1', {} as never)).rejects.toMatchObject({ code: 'invalid' })
  })

  it('opens and lists one of the server’s shared playlists, which nobody owns, for a member who said yes to their playlists alone', async () => {
    const songstress = await server(library)
    expect(await songstress.library.getPlaylist('p4', { userId: 'ana' })).toMatchObject({ name: 'Fresh' })
    expect(ids(await songstress.library.getPlaylistSongs('p4', { userId: 'ana' }))).toEqual(['s2'])
    expect(ids((await songstress.library.listPlaylists({ userId: 'ana' })).items)).toEqual(['p1', 'p2', 'p4'])
    for (const reader of [undefined, { userId: 'bo' }]) {
      expect(await songstress.library.getPlaylist('p4', reader)).toBeNull()
      expect(ids((await songstress.library.listPlaylists(reader)).items)).toEqual(['p1'])
    }
  })

  it('searches every word, case and accents aside, each kind by name, as many of each as asked', async () => {
    const songstress = await server(library)
    expect(await songstress.library.search('naima')).toMatchObject({ songs: [{ id: 's3' }], albums: [], artists: [] })
    const both = await songstress.library.search('MILES blue')
    expect([ids(both.songs), ids(both.albums), ids(both.artists)]).toEqual([['s2', 's1'], ['al1'], []])
    const artists = await songstress.library.search('miles', { types: ['artist'], limit: 1 })
    expect([ids(artists.songs), ids(artists.albums), ids(artists.artists)]).toEqual([[], [], ['ar1']])
    expect(ids((await songstress.library.search('', { limit: 2 })).songs)).toEqual(['s2', 's3'])
  })

  it('answers the members by name, and one by id; left out, the members the seed names', async () => {
    let songstress = await server(library)
    expect(await songstress.users.list()).toEqual([
      { id: 'ana', name: 'Ana' },
      { id: 'bo', name: 'Reyna' },
    ])
    expect(await songstress.users.get('bo')).toEqual({ id: 'bo', name: 'Reyna' })
    expect(await songstress.users.get('nobody')).toBeNull()
    host?.remove()
    songstress = await server({ yes: { u2: [] } })
    expect(await songstress.users.list()).toEqual([
      { id: 'member', name: 'member' },
      { id: 'u2', name: 'u2' },
    ])
  })

  it('lets an answer of the test’s own win', async () => {
    const songstress = await server(library, { answers: { 'library.getSong': () => ({ id: 's9', title: 'Answered', artist: 'The test' }) } })
    expect(await songstress.library.getSong('s1')).toMatchObject({ title: 'Answered' })
  })
})

describe('the mock’s lists, held to every option a list takes', () => {
  const library: MockHostOptions['library'] = {
    songs: [
      { id: 's1', title: 'So What', artist: 'Miles Davis', album: 'Kind of Blue', genre: 'Jazz', year: 1959, durationS: 545 },
      { id: 's2', title: 'Blue in Green', artist: 'Miles Davis', album: 'Kind of Blue', genre: 'jazz', year: 1959, durationS: 337 },
      { id: 's3', title: 'Naima', artist: 'John Coltrane', album: 'Giant Steps', genre: 'Jazz', year: 1960, durationS: 261 },
      { id: 's4', title: 'Formation', artist: 'Beyoncé', album: 'Lemonade', genre: 'Pop', year: 2016, durationS: 206 },
      { id: 's5', title: 'Untagged', artist: 'Someone' },
    ],
    albums: [
      { id: 'al1', name: 'Kind of Blue', artist: 'Miles Davis', genre: 'Jazz', year: 1959, songCount: 5 },
      { id: 'al2', name: 'Giant Steps', artist: 'John Coltrane', genre: 'Jazz', year: 1960, songCount: 7 },
      { id: 'al3', name: 'Lemonade', artist: 'Beyoncé', genre: 'Pop', year: 2016, songCount: 12 },
    ],
    artists: [
      { id: 'ar1', name: 'Miles Davis' },
      { id: 'ar2', name: 'Beyoncé' },
    ],
    favorites: { member: ['song:s3', 'album:al3', 'artist:ar2'] },
  }

  it('keeps a genre’s songs and albums, in any case, and passes artists by', async () => {
    const songstress = await server(library)
    expect(ids(await songstress.library.listSongs({ genre: 'JAZZ' }))).toEqual(['s2', 's3', 's1'])
    expect(ids(await songstress.library.listAlbums({ genre: 'pop' }))).toEqual(['al3'])
    expect(ids(await songstress.library.listArtists({ genre: 'Jazz' }))).toEqual(['ar2', 'ar1'])
  })

  it('keeps the years asked, an open end unbounded and a reversed pair turned, a song with no year as year 0', async () => {
    const songstress = await server(library)
    expect(ids(await songstress.library.listSongs({ fromYear: 1960 }))).toEqual(['s4', 's3'])
    expect(ids(await songstress.library.listSongs({ toYear: 1959 }))).toEqual(['s2', 's1', 's5'])
    expect(ids(await songstress.library.listSongs({ fromYear: 2016, toYear: 1960 }))).toEqual(['s4', 's3'])
    expect(ids(await songstress.library.listAlbums({ fromYear: 1960, toYear: 1960 }))).toEqual(['al2'])
    expect(ids(await songstress.library.listArtists({ fromYear: 2000 }))).toEqual(['ar2', 'ar1'])
  })

  it('keeps the member’s favourites when liked, and an item holding every word of a query', async () => {
    const songstress = await server(library)
    expect(ids(await songstress.library.listSongs({ liked: true }))).toEqual(['s3'])
    expect(ids(await songstress.library.listAlbums({ liked: true }))).toEqual(['al3'])
    expect(ids(await songstress.library.listArtists({ liked: true }))).toEqual(['ar2'])
    await songstress.library.setFavorite([{ type: 'song', id: 's1' }], true, { userId: 'member' })
    expect(ids(await songstress.library.listSongs({ liked: true }))).toEqual(['s3', 's1'])
    expect(ids(await songstress.library.listSongs({ query: 'miles green' }))).toEqual(['s2'])
    expect(ids(await songstress.library.listSongs({ query: 'beyonce' }))).toEqual(['s4'])
    // An id or a genre is no word a search finds an item by.
    expect(ids(await songstress.library.listSongs({ query: 's1' }))).toEqual([])
  })

  it('orders by each sort a kind has, either way, and refuses an order it does not have', async () => {
    const songstress = await server(library)
    expect(ids(await songstress.library.listSongs({ sort: 'year', order: 'desc' }))).toEqual(['s4', 's3', 's2', 's1', 's5'])
    expect(ids(await songstress.library.listSongs({ sort: 'duration' }))).toEqual(['s5', 's4', 's3', 's2', 's1'])
    expect(ids(await songstress.library.listSongs({ sort: 'artist' }))).toEqual(['s4', 's3', 's1', 's2', 's5'])
    expect(ids(await songstress.library.listAlbums({ sort: 'songCount', order: 'desc' }))).toEqual(['al3', 'al2', 'al1'])
    await expect(songstress.library.listArtists({ sort: 'year' })).rejects.toMatchObject({ code: 'invalid', message: 'artists are not sorted by "year"' })
    await expect(songstress.library.listSongs({ sort: 'songCount' })).rejects.toMatchObject({ code: 'invalid' })
    await expect(songstress.library.listSongs({ order: 'up' as never })).rejects.toMatchObject({ code: 'invalid', message: 'order is asc or desc' })
  })

  it('answers 50 when the limit is none or 0, and 100 at most', async () => {
    const songstress = await server({ songs: Array.from({ length: 120 }, (_, at) => ({ id: `s${at}`, title: `Song ${String(at).padStart(3, '0')}`, artist: 'A' })) })
    expect(await songstress.library.listSongs({ limit: 0 })).toMatchObject({ total: 120, nextOffset: 50 })
    expect((await songstress.library.listSongs({ limit: 500 })).items).toHaveLength(100)
  })
})
