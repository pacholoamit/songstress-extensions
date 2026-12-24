import { gzipSync } from 'node:zlib'
import { SongstressError, type NetRequest, type NetResponse } from 'songstress/server'
import { createMockHost, type MockHost } from 'songstress/testing'
import { afterEach, describe, expect, it, vi } from 'vitest'
import manifest from './songstress.json' with { type: 'json' }

// The SoundCloud the Mornye port's own tests stood in for (the worker's
// test_ext_real.py): its page hands out the client id through a script
// bundle; a track streams AAC over HLS in two segments. Against the SDK's
// mock host, given the manifest: a request to a host the manifest does not
// name is refused, as a server refuses it.

const CLIENT_ID = 'a1B2c3D4e5F6g7H8i9J0k1L2m3N4o5P6'
const TRACK = {
  id: 1234567890,
  kind: 'track',
  title: 'Midnight Drive',
  duration: 2000,
  full_duration: 2000,
  access: 'playable',
  streamable: true,
  track_authorization: 'auth-token',
  permalink_url: 'https://soundcloud.com/stub-artist/midnight-drive',
  artwork_url: 'https://i1.sndcdn.com/artworks-000abc-def-large.jpg',
  display_date: '2025-06-01T00:00:00Z',
  genre: 'Synthwave',
  user: { id: 42, username: 'Stub Artist' },
  publisher_metadata: { artist: 'Stub Artist', isrc: 'QZABC2500001' },
  media: {
    transcodings: [
      {
        url: 'https://api-v2.soundcloud.com/media/soundcloud:tracks:1234567890/abc/stream/hls',
        preset: 'aac_160k',
        snipped: false,
        format: { protocol: 'hls', mime_type: 'audio/mp4; codecs="mp4a.40.2"' },
        quality: 'sq',
      },
      {
        url: 'https://api-v2.soundcloud.com/media/soundcloud:tracks:1234567890/abc/preview/progressive',
        preset: 'mp3_0_0',
        snipped: true,
        format: { protocol: 'progressive', mime_type: 'audio/mpeg' },
      },
    ],
  },
}
const PLAYLIST = '#EXTM3U\n#EXT-X-VERSION:3\n#EXT-X-TARGETDURATION:1\n#EXT-X-MEDIA-SEQUENCE:0\n#EXTINF:1.0,\n../seg/0.aac\n#EXTINF:1.0,\n../seg/1.aac\n#EXT-X-ENDLIST\n'

type Answer = Partial<NetResponse> | ((request: NetRequest) => Partial<NetResponse>)

const ok = (value: unknown): Answer => ({ body: JSON.stringify(value), headers: { 'content-type': 'application/json' } })
const page = (body: string): Answer => ({ body, headers: { 'content-type': 'text/html' } })
/** A script past what the host answers in one request: refused as the host
 * refuses it, unless it is asked for gzipped, as base64. */
const large = (text: string): Answer => (request) => {
  if (request.headers?.['accept-encoding'] !== 'gzip' || request.responseEncoding !== 'base64') {
    throw new SongstressError('limit-exceeded', 'net.fetch: the answer is larger than 2621440 bytes')
  }
  return { headers: { 'content-encoding': 'gzip' }, body: gzipSync(text).toString('base64') }
}

/** SoundCloud's answers, by address, the first that fits: any other is a 404. */
let routes: [RegExp, Answer][] = []
let host: MockHost

async function soundcloud(): Promise<MockHost> {
  routes = [
    [/^https:\/\/soundcloud\.com\/$/, page('<html><script crossorigin src="https://a-v2.sndcdn.com/assets/49-4d5e6f.js"></script></html>')],
    // The script that holds the client id, three megabytes unpacked as SoundCloud's own is: handed over gzipped.
    [/\/assets\/49-4d5e6f\.js$/, large(`${'var a=1;'.repeat(375_000)}n.exports={client_id:"${CLIENT_ID}"}`)],
    [/api-v2\.soundcloud\.com\/search\/tracks\?/, ok({ collection: [TRACK] })],
    [/api-v2\.soundcloud\.com\/tracks\/1234567890\?/, ok(TRACK)],
    [/api-v2\.soundcloud\.com\/media\/.*\/stream\/hls\?.*track_authorization=auth-token/, ok({ url: 'https://cf-hls-media.sndcdn.com/playlist/abc/def/playlist.m3u8?P=1' })],
    [/cf-hls-media\.sndcdn\.com\/playlist\/abc\/def\/playlist\.m3u8/, page(PLAYLIST)],
    [/api-v2\.soundcloud\.com\/resolve\?url=https%3A%2F%2Fsoundcloud\.com%2Fstub-artist%2Fmidnight-drive/, ok(TRACK)],
  ]
  return start()
}

async function start(): Promise<MockHost> {
  host = createMockHost({
    manifest,
    fetch: (url, request) => {
      const answer = routes.find(([address]) => address.test(url))?.[1] ?? { status: 404, body: 'not found' }
      return typeof answer === 'function' ? answer(request) : answer
    },
  })
  vi.resetModules()
  await import('./src/server')
  return host
}

afterEach(() => host.remove())

const asked = (mock: MockHost, part: string) => mock.requests.some((request) => request.url.includes(part))
const query = { text: 'midnight drive', types: ['track' as const], limit: 5, offset: 0 }

describe('the SoundCloud port', () => {
  it('reads a script small enough for one request as it is', async () => {
    const mock = await soundcloud()
    routes.unshift([/\/assets\/49-4d5e6f\.js$/, page(`n.exports={client_id:"${CLIENT_ID}"}`)])
    await mock.provider('search', 'soundcloud').search(query, {})
    expect(asked(mock, `client_id=${CLIENT_ID}`)).toBe(true)
  })

  it('searches through the client id its site hands out', async () => {
    const mock = await soundcloud()
    const found = await mock.provider('search', 'soundcloud').search(query, {})
    expect(found.tracks?.[0]).toMatchObject({ id: '1234567890', title: 'Midnight Drive', artists: ['Stub Artist'], isrc: 'QZABC2500001', durationS: 2 })
    expect(found.tracks?.[0]?.coverUrl).toBe('https://i1.sndcdn.com/artworks-000abc-def-original.jpg')
    expect(asked(mock, `client_id=${CLIENT_ID}`)).toBe(true)
    // The client id is kept, so the next search asks the site nothing.
    expect(mock.calls.some((call) => call.member === 'storage.set' && call.args[0] === 'client-id')).toBe(true)
    expect(mock.requests.every((request) => request.request.headers?.['user-agent']?.startsWith('Mozilla/5.0 '))).toBe(true)
  })

  it('finds the track to acquire and hands out its segments, joined by Songstress', async () => {
    const download = (await soundcloud()).provider('download', 'soundcloud')
    expect(await download.check({ title: 'Midnight Drive', artist: 'Stub Artist', durationS: 2 }, {})).toEqual({ available: true, id: '1234567890' })
    expect(await download.locate({ id: '1234567890', quality: 'aac-160' }, {})).toEqual({
      location: {
        kind: 'segments',
        urls: ['https://cf-hls-media.sndcdn.com/playlist/abc/seg/0.aac', 'https://cf-hls-media.sndcdn.com/playlist/abc/seg/1.aac'],
        initUrl: undefined,
        container: 'm4a',
      },
      tags: { isrc: 'QZABC2500001' },
    })
  })

  it('takes no stream that is encrypted, in byte ranges, or shorter than the track', async () => {
    const download = (await soundcloud()).provider('download', 'soundcloud')
    const refused: [string, string][] = [
      [PLAYLIST.replace('#EXTINF', '#EXT-X-KEY:METHOD=SAMPLE-AES,URI="skd://key"\n#EXTINF'), 'the stream is encrypted'],
      [PLAYLIST.replace('#EXTINF', '#EXT-X-BYTERANGE:900@0\n#EXTINF'), 'the stream is in byte ranges'],
      [PLAYLIST.replaceAll('#EXTINF:1.0', '#EXTINF:30.0'), 'the stream is not the whole track'],
      [PLAYLIST.replace('#EXT-X-ENDLIST\n', ''), 'the HLS playlist is incomplete'],
    ]
    for (const [playlist, message] of refused) {
      routes.unshift([/playlist\.m3u8/, page(playlist)])
      await expect(download.locate({ id: '1234567890', quality: 'aac-160' }, {})).rejects.toMatchObject({ code: 'unavailable', message })
    }
    routes.unshift([/playlist\.m3u8/, page(PLAYLIST.replace('#EXTINF', '#EXT-X-KEY:METHOD=NONE\n#EXT-X-MAP:URI="init.mp4"\n#EXTINF'))])
    expect(await download.locate({ id: '1234567890', quality: 'aac-160' }, {})).toMatchObject({
      location: { kind: 'segments', initUrl: 'https://cf-hls-media.sndcdn.com/playlist/abc/def/init.mp4' },
    })
  })

  it('takes no preview for the track: one SoundCloud only snips, or blocks here, is not to be had', async () => {
    const download = (await soundcloud()).provider('download', 'soundcloud')
    for (const policy of ['SNIP', 'BLOCK']) {
      routes.unshift([/\/search\/tracks\?/, ok({ collection: [{ ...TRACK, policy }] })], [/\/tracks\/1234567890\?/, ok({ ...TRACK, policy })])
      expect(await download.check({ title: 'Midnight Drive', artist: 'Stub Artist', durationS: 2 }, {})).toEqual({ available: false })
      expect(await download.locate({ id: '1234567890', quality: 'aac-160' }, {})).toBeNull()
    }
  })

  // Each upload holds the song's whole title, and SoundCloud lists it first.
  it.each([
    ['a remix', { title: 'Midnight Drive (Lockbox Remix)' }],
    ['a cover', { title: 'Midnight Drive (cover)' }],
    ['a sped up copy', { title: 'Stub Artist - Midnight Drive [sped up]' }],
    ["a namesake by someone else", { user: { id: 7, username: 'Another' }, publisher_metadata: {} }],
    ['an hour of it', { duration: 3_600_000, full_duration: 3_600_000 }],
    ["a stranger's version in another language", { title: '[Stub Artist на русском] Midnight Drive', user: { id: 7, username: 'Another' }, publisher_metadata: {} }],
    ["a cover its release names", { title: 'Stub Artist - Midnight Drive', publisher_metadata: { artist: 'Another', isrc: 'QZHZD1990824' } }],
  ])('takes %s for no song', async (_, differs) => {
    const mock = await soundcloud()
    const song = { title: 'Midnight Drive', artist: 'Stub Artist', durationS: 2 }
    routes.unshift([/\/search\/tracks\?/, ok({ collection: [{ ...TRACK, id: 1, ...differs }, TRACK] })])
    expect(await mock.provider('download', 'soundcloud').check(song, {})).toEqual({ available: true, id: '1234567890' })
    routes.unshift([/\/search\/tracks\?/, ok({ collection: [{ ...TRACK, id: 1, ...differs }] })])
    expect(await mock.provider('download', 'soundcloud').check(song, {})).toEqual({ available: false })
  })

  it('knows the song under an uploader\'s own name, and a remix wanted by name', async () => {
    const mock = await soundcloud()
    const download = mock.provider('download', 'soundcloud')
    const upload = { ...TRACK, title: 'Stub Artist & Friend - Midnight Drive', user: { id: 9, username: 'A Label' }, publisher_metadata: {} }
    routes.unshift([/\/search\/tracks\?/, ok({ collection: [upload] })])
    expect(await download.check({ title: 'Midnight Drive', artist: 'Stub Artist', durationS: 2 }, {})).toMatchObject({ available: true })
    routes.unshift([/\/search\/tracks\?/, ok({ collection: [TRACK, { ...TRACK, id: 6, title: 'Midnight Drive (Rezz Remix)' }, { ...TRACK, id: 5, title: 'Midnight Drive [LOCKBOX REMIX]' }] })])
    expect(await download.check({ title: 'Midnight Drive (Lockbox Remix)', artist: 'Stub Artist' }, {})).toEqual({ available: true, id: '5' })
    // Up by its remixer, who is not the song's artist.
    const remix = { ...TRACK, id: 11, title: 'Stub Artist - Midnight Drive (Lockbox Remix)', user: { id: 12, username: 'Lockbox' }, publisher_metadata: {} }
    routes.unshift([/\/search\/tracks\?/, ok({ collection: [remix] })])
    expect(await download.check({ title: 'Midnight Drive (Lockbox Remix)', artist: 'Stub Artist' }, {})).toEqual({ available: true, id: '11' })
  })

  it('asks again without who features on the song, where its whole title finds nothing', async () => {
    const mock = await soundcloud()
    routes.unshift([/\/search\/tracks\?q=[^&]*feat/, ok({ collection: [] })])
    expect(await mock.provider('metadata', 'soundcloud').enrich!({ title: 'Midnight Drive (feat. Someone)', artist: 'Stub Artist' }, {})).toMatchObject({
      isrc: 'QZABC2500001',
      genre: 'Synthwave',
    })
    expect(mock.requests.filter((request) => request.url.includes('/search/tracks')).length).toBe(2)
  })

  it("reads a song's facts off its artist's own track, though SoundCloud only previews it", async () => {
    const mock = await soundcloud()
    const own = { ...TRACK, policy: 'SNIP', duration: 30_000, full_duration: 214_000 }
    const fan = { ...TRACK, id: 6, title: 'Stub Artist - Midnight Drive', genre: 'Lofi', user: { id: 7, username: 'Another' }, publisher_metadata: { isrc: 'QZHPJ2094570' } }
    const song = { title: 'Midnight Drive', artist: 'Stub Artist', durationS: 213 }
    const facts = () => mock.provider('metadata', 'soundcloud').enrich!(song, {})
    routes.unshift([/\/search\/tracks\?/, ok({ collection: [fan, own] })])
    expect(await facts()).toMatchObject({ isrc: 'QZABC2500001', genre: 'Synthwave' })
    routes.unshift([/\/search\/tracks\?/, ok({ collection: [{ ...fan, full_duration: 214_000 }] })])
    expect(await facts()).toBeNull()
  })

  it('suggests the tracks SoundCloud relates to a song, by their own names', async () => {
    const mock = await soundcloud()
    const related = [
      { ...TRACK, id: 2, title: 'San Holo - Light', user: { id: 3, username: 'San Holo' }, publisher_metadata: { artist: 'San Holo', isrc: 'NLRD51630379' } },
      { ...TRACK, id: 3, title: 'Only a taste', policy: 'SNIP', duration: 30_000, full_duration: 200_000 },
      { ...TRACK, id: 8, title: 'Illenium - Crawl Outta Love (ft. Annika Wells)', publisher_metadata: { artist: 'Illenium, Annika Wells' } },
      { ...TRACK, id: 4, title: 'Neon' },
    ]
    routes.unshift([/\/tracks\/1234567890\/related\?limit=5&/, ok({ collection: related })])
    const recommend = mock.provider('recommend', 'soundcloud')
    expect(await recommend.similarTracks!({ title: 'Midnight Drive', artist: 'Stub Artist' }, 5, {})).toMatchObject([
      { title: 'Light', artist: 'San Holo', isrc: 'NLRD51630379' },
      { title: 'Only a taste', artist: 'Stub Artist', durationS: 200 },
      { title: 'Crawl Outta Love (ft. Annika Wells)', artist: 'Illenium, Annika Wells' },
      { title: 'Neon', artist: 'Stub Artist' },
    ])
    expect(await recommend.similarTracks!({ title: 'Nothing like it', artist: 'Nobody' }, 5, {})).toEqual([])
    expect(await recommend.similarTracks!({ artist: 'Stub Artist' }, 5, {})).toEqual([])
  })

  it("reads an artist's albums to the last page, without their tracks", async () => {
    const mock = await soundcloud()
    const album = (id: number) => ({ id, kind: 'playlist', title: `Album ${id}`, is_album: true, release_date: '2024-05-04T00:00:00Z', display_date: '2025-01-01T00:00:00Z', user: TRACK.user })
    routes.push(
      [/\/users\/42\?/, ok({ id: 42, username: 'Stub Artist' })],
      [/\/users\/42\/albums\?.*offset=50/, ok({ collection: [album(3)], next_href: null })],
      [/\/users\/42\/albums\?/, ok({ collection: [album(1), album(2)], next_href: 'https://api-v2.soundcloud.com/users/42/albums?offset=50&limit=50' })],
    )
    const artist = await mock.provider('lookup', 'soundcloud').artist!('42', {})
    expect(artist?.albums?.map((found) => found.title)).toEqual(['Album 1', 'Album 2', 'Album 3'])
    expect(artist?.albums?.[0]?.releaseDate).toBe('2024-05-04')
    expect(mock.requests.filter((request) => request.url.includes('/albums?')).every((request) => request.url.includes('representation=mini'))).toBe(true)
  })

  it('reads a pasted link, and a track it does not know is nothing', async () => {
    const mock = await soundcloud()
    expect(await mock.provider('links', 'soundcloud').resolve('https://m.soundcloud.com/stub-artist/midnight-drive', {})).toMatchObject({
      type: 'track',
      track: { id: '1234567890' },
    })
    const lookup = mock.provider('lookup', 'soundcloud')
    expect(await lookup.track!('999', {})).toBeNull()
    expect(await lookup.track!('not-an-id', {})).toBeNull()
  })

  it('says SoundCloud is unavailable when its site hands out no client id', async () => {
    routes = []
    const mock = await start()
    await expect(mock.provider('search', 'soundcloud').search({ ...query, text: 'x' }, {})).rejects.toMatchObject({
      name: 'ProviderFailure',
      code: 'unavailable',
    })
  })
})
