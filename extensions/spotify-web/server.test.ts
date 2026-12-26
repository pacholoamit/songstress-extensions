import type { NetRequest, NetResponse } from 'songstress/server'
import { createMockHost, type MockHost } from 'songstress/testing'
import { afterEach, describe, expect, it, vi } from 'vitest'
import manifest from './songstress.json' with { type: 'json' }
import { codeFor } from './src/totp'

// Against the SDK's mock host, given the manifest: a request to a host the
// manifest does not name is refused, as a server refuses it.

const TRACK_ID = '4uLU6hMCjMI75M1A2tKUQC'
const ALBUM_ID = '1ATL5GLyefJaxhQzSPVrLX'
const TRACK = {
  uri: `spotify:track:${TRACK_ID}`,
  name: 'Never Gonna Give You Up',
  trackNumber: 1,
  discNumber: 1,
  duration: { totalMilliseconds: 213573 },
  contentRating: { label: 'NONE' },
  artists: { items: [{ uri: 'spotify:artist:0gxyHStUsqpMadRV0Di1Qt', profile: { name: 'Rick Astley' } }] },
  albumOfTrack: {
    uri: `spotify:album:${ALBUM_ID}`,
    name: 'Whenever You Need Somebody',
    date: { isoString: '1987-11-12T00:00:00Z' },
    coverArt: { sources: [{ url: 'https://i.scdn.co/image/ab67616d0000b273abc', width: 640, height: 640 }] },
  },
}

const track = (id: string, name: string, artist = 'Rick Astley', album = TRACK.albumOfTrack.name) => ({
  ...TRACK,
  __typename: 'Track',
  uri: `spotify:track:${id.padEnd(22, '0')}`,
  name,
  artists: { items: [{ uri: 'spotify:artist:0gxyHStUsqpMadRV0Di1Qt', profile: { name: artist } }] },
  albumOfTrack: { ...TRACK.albumOfTrack, name: album },
})

/** A protobuf message: a number is sent as Spotify sends one, twice itself. */
function message(fields: [number, number[] | string | number][]): number[] {
  const out: number[] = []
  for (const [n, value] of fields) {
    if (typeof value === 'number') {
      const sent = value * 2
      out.push(n << 3, ...(sent > 127 ? [(sent & 0x7f) | 0x80, sent >> 7] : [sent]))
      continue
    }
    const bytes = typeof value === 'string' ? [...Buffer.from(value)] : value
    out.push((n << 3) | 2, bytes.length, ...bytes)
  }
  return out
}

const METADATA = message([
  [3, message([[2, 'Whenever You Need Somebody'], [5, 'RCA Records Label'], [6, message([[1, 1987], [2, 11], [3, 12]])], [8, 'dance pop']])],
  [6, 2],
  [10, message([[1, 'isrc'], [2, 'gbarl9300135']])],
])

const RADIO_ID = '37i9dQZF1E8UJ1xRHXd2z2'
const ARTIST = { uri: 'spotify:artist:0gxyHStUsqpMadRV0Di1Qt', profile: { name: 'Rick Astley', biography: { text: 'Sang <a href="spotify:track:x">one song</a> &amp; more.' } } }
const ALBUM = { __typename: 'Album', uri: `spotify:album:${ALBUM_ID}`, name: 'Whenever You Need Somebody', type: 'ALBUM', artists: { items: [ARTIST] }, coverArt: TRACK.albumOfTrack.coverArt }
const drawnBySpotify = { items: [{ sources: [{ url: 'https://pickasso.spotifycdn.com/image/radio', width: null, height: null }] }] }
const section = (title: string, ...items: unknown[]) => ({ data: { title: { text: title } }, sectionItems: { items: items.map((data) => ({ content: { data } })) } })
const HOME = [
  section('Trending songs', track('Trending', 'Together Forever')),
  section('Popular artists', { __typename: 'Artist', ...ARTIST }),
  section('Popular albums and singles', ALBUM),
  section('Popular radio', { __typename: 'Playlist', uri: `spotify:playlist:${RADIO_ID}`, name: 'Rick Astley Radio', images: drawnBySpotify }),
]

/** What a search finds: one song, unless a test says otherwise. */
let found: unknown[] = [TRACK]
/** While true, Spotify answers nothing but errors. */
let down = false

function query(operation: string): unknown {
  switch (operation) {
    case 'searchDesktop':
      return { data: { searchV2: { tracksV2: { items: found.map((data) => ({ item: { data } })) }, artists: { items: [{ data: ARTIST }] } } } }
    case 'getAlbum':
      return { data: { albumUnion: { ...ALBUM, tracksV2: { totalCount: 1, items: [{ track: TRACK }] } } } }
    case 'fetchPlaylist':
      return { data: { playlistV2: { name: 'Rick Astley Radio', ownerV2: { data: { name: 'Spotify' } }, images: drawnBySpotify, content: { totalCount: 2, items: [TRACK, track('Wham', 'Freedom', 'Wham!')].map((data) => ({ itemV2: { data } })) } } } }
    case 'queryArtistOverview':
      return { data: { artistUnion: ARTIST } }
    case 'home':
      return { data: { home: { sectionContainer: { sections: { items: HOME } } } } }
    case 'getTrack':
      return { data: { trackUnion: TRACK } }
  }
  return {}
}

type Answer = Partial<NetResponse> | ((request: NetRequest) => Partial<NetResponse>)

const ok = (value: unknown): Answer => ({ body: JSON.stringify(value), headers: { 'content-type': 'application/json' } })
const config = Buffer.from(JSON.stringify({ clientVersion: '1.2.52.404' })).toString('base64')

/** Spotify's answers, by method and address: any other is a 404. */
const ROUTES: [string, RegExp, Answer][] = [
  ['GET', /^https:\/\/open\.spotify\.com$/, { body: `<script id="appServerConfig" type="text/plain">${config}</script>`, headers: { 'content-type': 'text/html', 'set-cookie': 'sp_t=device-1; Expires=Wed, 21 Oct 2027 07:28:00 GMT; Path=/, sp_landing=x' } }],
  ['GET', /^https:\/\/open\.spotify\.com\/api\/token\?reason=init&productType=web-player&totp=\d{6}&totpVer=61&totpServer=\d{6}$/, () => ok({ accessToken: 'access-1', clientId: 'client-1', accessTokenExpirationTimestampMs: Date.now() + 3600_000 }) as Partial<NetResponse>],
  ['POST', /^https:\/\/clienttoken\.spotify\.com\/v1\/clienttoken$/, ok({ response_type: 'RESPONSE_GRANTED_TOKEN_RESPONSE', granted_token: { token: 'client-token-1', expires_after_seconds: 1209600 } })],
  ['POST', /^https:\/\/api-partner\.spotify\.com\/pathfinder\/v2\/query$/, (request) => ok(query(JSON.parse(request.body ?? '{}').operationName)) as Partial<NetResponse>],
  ['GET', /spclient\.wg\.spotify\.com\/metadata\/4\/track\/[0-9a-f]{32}\?market=from_token/, { status: 200, body: Buffer.from(METADATA).toString('base64') }],
  ['GET', /spclient\.wg\.spotify\.com\/metadata\/4\/album\/[0-9a-f]{32}\?market=from_token/, { status: 200, body: Buffer.from(message([[10, message([[1, 'upc'], [2, '0886443300000']])]])).toString('base64') }],
  ['GET', /inspiredby-mix\/v2\/seed_to_playlist\/spotify:(track:4uLU6hMCjMI75M1A2tKUQC|artist:0gxyHStUsqpMadRV0Di1Qt)\?response-format=json$/, ok({ total: 1, mediaItems: [{ uri: `spotify:playlist:${RADIO_ID}` }] })],
  ['GET', /api\.deezer\.com\/track\/isrc:GBARL9300135/, ok({ id: 781592622 })],
]

let host: MockHost | undefined

async function spotify(): Promise<MockHost> {
  const mock = createMockHost({
    manifest,
    fetch: (url, request) => {
      if (down) return { status: 503, body: 'busy' }
      const route = ROUTES.find(([method, address]) => method === (request.method ?? 'GET') && address.test(url))
      const answer = route?.[2] ?? { status: 404, body: 'not found' }
      return typeof answer === 'function' ? answer(request) : answer
    },
  })
  host = mock
  vi.resetModules()
  await import('./src/server')
  return mock
}

afterEach(() => {
  found = [TRACK]
  down = false
  host?.remove()
})

describe('the Spotify Web port', () => {
  it('makes the one-time code RFC 6238 does', () => {
    const key = [...Buffer.from('12345678901234567890')]
    expect(codeFor(key, 59_000)).toBe('287082')
    expect(codeFor(key, 1111111109_000)).toBe('081804')
  })

  it('searches as the web player does, its session kept, and joins Spotify', async () => {
    const mock = await spotify()
    const found = await mock.provider('search', 'spotify-web').search({ text: 'never gonna', types: ['track'], limit: 10, offset: 0 }, {})
    expect(found.tracks?.[0]).toMatchObject({
      id: TRACK_ID,
      title: 'Never Gonna Give You Up',
      artists: ['Rick Astley'],
      album: 'Whenever You Need Somebody',
      albumId: ALBUM_ID,
      releaseDate: '1987-11-12',
      durationS: 213.573,
      ids: { spotify: TRACK_ID },
      coverUrl: 'https://i.scdn.co/image/ab67616d000082c1abc',
    })
    const kept = mock.calls.findLast((call) => call.member === 'storage.set' && call.args[0] === 'session')?.args[1] as { value: { deviceId: string } } | undefined
    expect(kept?.value.deviceId).toBe('device-1')
    expect(mock.requests.every((request) => request.request.headers?.['user-agent']?.startsWith('Mozilla/5.0 '))).toBe(true)
  })

  it("fills a track with its ISRC from Spotify's own metadata, and Deezer's id", async () => {
    const mock = await spotify()
    const facts = await mock.provider('metadata', 'spotify-web').enrich!({ title: 'Never Gonna Give You Up', artist: 'Rick Astley', ids: { spotify: TRACK_ID } }, {})
    expect(facts).toEqual({ isrc: 'GBARL9300135', explicit: false, label: 'RCA Records Label', genre: 'dance pop', releaseDate: '1987-11-12', ids: { spotify: TRACK_ID, deezer: '781592622' } })
  })

  it("leaves out a compilation's label and date, which are not the song's", async () => {
    const mock = await spotify()
    const facts = await mock.provider('metadata', 'spotify-web').enrich!({ title: 'Never Gonna Give You Up', artist: 'Rick Astley', album: 'Now 10', ids: { spotify: TRACK_ID } }, {})
    expect(facts).toMatchObject({ isrc: 'GBARL9300135', genre: 'dance pop' })
    expect(facts?.label ?? facts?.releaseDate).toBeUndefined()
  })

  it('never takes another version for the song', async () => {
    const metadata = (await spotify()).provider('metadata', 'spotify-web')
    const spotifyId = async (title: string) => (await metadata.enrich!({ title, artist: 'Rick Astley' }, {}))?.ids?.spotify
    found = [track('Live', 'Never Gonna Give You Up - Live'), track('Mix', 'Never Gonna Give You Up - Cake Mix'), track('Remaster', 'Never Gonna Give You Up - 2022 Remaster')]
    expect(await spotifyId('Never Gonna Give You Up')).toMatch(/^Remaster/)
    expect(await spotifyId('Never Gonna Give You Up (Live)')).toMatch(/^Live/)
    expect(await spotifyId('Never Gonna Give You Up (Cake Mix)')).toMatch(/^Mix/)
    expect(await spotifyId('Never Gonna Give You Up (Escape Mix)')).toBeUndefined()
  })

  it("opens a track with its ISRC and disc, an album with its barcode, and an artist's life in plain words", async () => {
    const lookup = (await spotify()).provider('lookup', 'spotify-web')
    expect(await lookup.track!(TRACK_ID, {})).toMatchObject({ title: 'Never Gonna Give You Up', isrc: 'GBARL9300135', discNumber: 1 })
    expect(await lookup.album!(ALBUM_ID, {})).toMatchObject({ kind: 'album', upc: '0886443300000', tracks: [{ id: TRACK_ID }] })
    expect((await lookup.artist!('0gxyHStUsqpMadRV0Di1Qt', {}))?.biography).toBe('Sang one song & more.')
  })

  it("recommends the songs of a song's radio and of an artist's, the song itself left out", async () => {
    const recommend = (await spotify()).provider('recommend', 'spotify-web')
    const songs = await recommend.similarTracks!({ title: 'Never Gonna Give You Up', artist: 'Rick Astley' }, 20, {})
    expect(songs.map(({ title, artist }) => [title, artist])).toEqual([['Freedom', 'Wham!']])
    expect((await recommend.artistRadio!({ artist: 'rick astley' }, 20, {})).map(({ title }) => title)).toEqual(['Never Gonna Give You Up', 'Freedom'])
    expect(await recommend.artistRadio!({ artist: 'Somebody Else' }, 20, {})).toEqual([])
  })

  it('reads open.spotify.com, intl- and spotify: links', async () => {
    const links = (await spotify()).provider('links', 'spotify-web')
    for (const link of [`https://open.spotify.com/track/${TRACK_ID}`, `https://open.spotify.com/intl-de/track/${TRACK_ID}?si=x`, `spotify:track:${TRACK_ID}`]) {
      expect(await links.resolve(link, {})).toMatchObject({ type: 'track', track: { id: TRACK_ID } })
    }
    expect(await links.resolve('https://open.spotify.com/show/x', {})).toBeNull()
  })
})

describe("Spotify Web's page", () => {
  const drawn = async (page: string, params?: Record<string, string>) => JSON.stringify(await host!.render('page', page, { params }))

  it('shows what Spotify has today, with the covers it may show, and asks once in a while', async () => {
    const mock = await spotify()
    const page = await drawn('browse')
    for (const words of ['Trending songs', 'Together Forever', 'Popular albums and singles', 'Whenever You Need Somebody', 'Rick Astley Radio', 'i.scdn.co/image/ab67616d00001e02abc', 'i.scdn.co/image/ab67616d00004851abc']) expect(page).toContain(words)
    for (const words of ['Popular artists', 'spotifycdn']) expect(page).not.toContain(words)
    const asked = mock.requests.length
    expect(await drawn('browse')).toBe(page)
    expect(mock.requests).toHaveLength(asked)
  })

  it("opens an album and a playlist on Songstress's own page, by an id its own lookup takes, and keeps each one's link", async () => {
    const mock = await spotify()
    const page = await mock.mount('page', 'browse')
    for (const card of [ALBUM_ID, RADIO_ID]) await page.press(card)
    expect(mock.navigated).toEqual([
      { catalog: 'album', source: 'spotify-web', id: ALBUM_ID },
      { catalog: 'playlist', source: 'spotify-web', id: RADIO_ID },
    ])
    // Nothing else of the page opens anything: a song has its link alone.
    expect(JSON.stringify(page.tree).match(/"navigate"/g)).toHaveLength(2)
    const lookup = mock.provider('lookup', 'spotify-web')
    expect(await lookup.album!(ALBUM_ID, {})).toMatchObject({ id: ALBUM_ID, tracks: [{ title: 'Never Gonna Give You Up' }] })
    expect(await lookup.playlist!(RADIO_ID, {})).toMatchObject({ id: RADIO_ID, tracks: [{}, { title: 'Freedom' }] })
    const copied = [...JSON.stringify(page.tree).matchAll(/"text":"(https:[^"]+)"/g)].map(([, link]) => link)
    expect(copied).toEqual([`https://open.spotify.com/album/${ALBUM_ID}`, expect.stringContaining('https://open.spotify.com/track/'), `https://open.spotify.com/playlist/${RADIO_ID}`])
    expect(JSON.stringify(page.tree)).toContain('To follow a playlist as it changes, copy its link')
  })

  it('leads a link kept from before 1.2.0 on, and asks Spotify nothing', async () => {
    const mock = await spotify()
    const page = await mock.mount('page', 'collection', { params: { kind: 'album', id: ALBUM_ID } })
    await page.press('Open the album')
    expect(mock.navigated).toEqual([{ catalog: 'album', source: 'spotify-web', id: ALBUM_ID }])
    expect(mock.requests).toEqual([])
  })

  it("says so when Spotify can't be reached", async () => {
    await spotify()
    down = true
    expect(await drawn('browse')).toContain("can't be reached")
  })
})
