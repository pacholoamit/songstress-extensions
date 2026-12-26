import { gzipSync } from 'node:zlib'
import { SongstressError, type NetRequest, type NetResponse, type SettingValue } from 'songstress/server'
import { createMockHost, type MockHost } from 'songstress/testing'
import { afterEach, describe, expect, it, vi } from 'vitest'
import manifest from './songstress.json' with { type: 'json' }

// The Apple Music the Mornye port's own tests stood in for (the worker's
// test_ext_real.py): music.apple.com's page embeds a developer token;
// lyrics come as TTML, for a Media User Token only. Against the SDK's mock
// host, given the manifest: a request to a host the manifest does not name
// is refused, as a server refuses it.

function devToken(): string {
  const part = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url')
  const now = Math.floor(Date.now() / 1000)
  return [part({ alg: 'ES256', kid: 'K' }), part({ iss: 'T', iat: now, exp: now + 86400 }), 'c2ln'].join('.')
}

const SONG = {
  id: '1499378615',
  type: 'songs',
  attributes: {
    name: 'Stub Song',
    artistName: 'Stub Band',
    albumName: 'Stub Album',
    durationInMillis: 200040,
    isrc: 'USSTB2000001',
    trackNumber: 3,
    releaseDate: '2020-03-20',
    artwork: { url: 'https://is1-ssl.mzstatic.com/image/thumb/Music/x/{w}x{h}bb.jpg' },
    url: 'https://music.apple.com/us/album/stub-song/1499378600?i=1499378615',
  },
}
/** Another song: SONG with other words on it. */
const song = (id: string, attributes: Record<string, unknown>) => ({ ...SONG, id, attributes: { ...SONG.attributes, ...attributes } })
const album = (id: string, name: string, attributes: Record<string, unknown> = {}, tracks: unknown[] = []) => ({
  id,
  type: 'albums',
  attributes: { name, artistName: 'Stub Band', releaseDate: '2020-03-20', recordLabel: 'Stub Records', artwork: SONG.attributes.artwork, url: `https://music.apple.com/us/album/x/${id}`, ...attributes },
  relationships: { tracks: { data: tracks } },
})
const CHART = {
  id: 'pl.d25f5d1181894928af76c85c967f8f31',
  type: 'playlists',
  attributes: { name: 'Top 100: Global', curatorName: 'Apple Music', artwork: SONG.attributes.artwork, url: 'https://music.apple.com/us/playlist/top-100-global/pl.d25f5d1181894928af76c85c967f8f31' },
}
const CHARTS = { results: { songs: [{ data: [SONG] }], albums: [{ data: [album('1499378600', 'Stub Album')] }], playlists: [{ data: [] }], dailyGlobalTopCharts: [{ data: [CHART] }] } }
const TTML =
  '<tt xmlns="http://www.w3.org/ns/ttml" itunes:timing="Line"><head><metadata><iTunesMetadata><translations>' +
  '<translation xml:lang="es"><text for="L1">Hola</text></translation></translations></iTunesMetadata></metadata></head>' +
  '<body dur="00:10.000"><div>' +
  '<p begin="00:01.000" end="00:03.000" itunes:key="L1">Hello <span ttm:role="x-bg"><span begin="1.5">(oh)</span></span>stub</p>' +
  '<p begin="00:03.500" end="00:05.000" itunes:key="L2">Second &amp; last line</p>' +
  '</div></body></tt>'

type Answer = Partial<NetResponse> | ((request: NetRequest) => Partial<NetResponse>)

const ok = (value: unknown): Answer => ({ body: JSON.stringify(value), headers: { 'content-type': 'application/json' } })
const page = (body: string): Answer => ({ body, headers: { 'content-type': 'text/html' } })
const answered = (answer: Answer, request: NetRequest) => (typeof answer === 'function' ? answer(request) : answer)

/** Apple's answers, by address, the first that fits: any other is a 404. */
let routes: [RegExp, Answer][] = []
let host: MockHost | undefined

async function start(settings: Record<string, SettingValue>): Promise<MockHost> {
  const mock = createMockHost({
    manifest,
    settings,
    fetch: (url, request) => answered(routes.find(([address]) => address.test(url))?.[1] ?? { status: 404, body: 'not found' }, request),
  })
  host = mock
  vi.resetModules()
  await import('./src/server')
  return mock
}

async function apple(settings: Record<string, SettingValue>): Promise<MockHost> {
  routes = [
    [/^https:\/\/music\.apple\.com\/us\/browse$/, page(`<iframe src="https://embed.music.apple.com/?devToken=${devToken()}"></iframe>`)],
    [/amp-api\.music\.apple\.com\/v1\/catalog\/us\/search\?/, ok({ results: { songs: { data: [SONG] } } })],
    [/amp-api\.music\.apple\.com\/v1\/catalog\/us\/albums\?/, ok({ data: [] })],
    [
      /\/v1\/catalog\/us\/songs\/1499378615\/syllable-lyrics/,
      (request) => answered(request.headers?.['media-user-token'] === 'mut-123' ? ok({ data: [{ attributes: { ttml: TTML } }] }) : { status: 401, body: '' }, request),
    ],
  ]
  return start(settings)
}

afterEach(() => host?.remove())

const query = { text: 'stub song', types: ['track' as const], limit: 5, offset: 0 }
const asked = (mock: MockHost, part: string) => mock.requests.some((request) => request.url.includes(part))

describe('the Apple Music port', () => {
  it('searches the catalogue with the token its page embeds, and joins iTunes', async () => {
    const mock = await apple({ storefront: 'us' })
    const found = await mock.provider('search', 'apple-music').search(query, {})
    expect(found.tracks?.[0]).toMatchObject({
      id: '1499378615',
      title: 'Stub Song',
      artists: ['Stub Band'],
      isrc: 'USSTB2000001',
      albumId: '1499378600',
      ids: { itunes: '1499378615' },
      coverUrl: 'https://is1-ssl.mzstatic.com/image/thumb/Music/x/1200x1200bb.jpg',
    })
    expect(mock.requests.every((request) => request.request.headers?.['user-agent']?.startsWith('Mozilla/5.0 '))).toBe(true)
  })

  it('finds the token in a script larger than one request may answer, by asking for it gzipped', async () => {
    const now = Math.floor(Date.now() / 1000)
    const claims = Buffer.from(JSON.stringify({ iss: 'AMPWebPlay', iat: now, exp: now + 86400 })).toString('base64url')
    const token = `eyJhbGciOiJFUzI1NiIsInR5cCI6IkpXVCIsImtpZCI6IldlYlBsYXlLaWQifQ.${claims}.c2ln`
    const script = `${'var a=1;'.repeat(125_000)}const t="${token}";${'var b=2;'.repeat(250_000)}`
    const asked: (string | undefined)[] = []
    routes = [
      [/^https:\/\/music\.apple\.com\/us\/browse$/, page('<script type="module" crossorigin src="/assets/index~B8RK.js"></script>')],
      [
        /^https:\/\/music\.apple\.com\/assets\/index~B8RK\.js$/,
        (request) => {
          asked.push(request.headers?.['accept-encoding'], request.responseEncoding)
          // Three megabytes unpacked, the token a megabyte in, as Apple's own script is: past what the host
          // answers in one request, so refused as the host refuses it unless asked for gzipped.
          if (request.headers?.['accept-encoding'] !== 'gzip') throw new SongstressError('limit-exceeded', 'net.fetch: the answer is larger than 2621440 bytes')
          return { headers: { 'content-encoding': 'gzip' }, body: gzipSync(script).toString('base64') }
        },
      ],
      [
        /amp-api\.music\.apple\.com\/v1\/catalog\/us\/search\?/,
        (request) => answered(request.headers?.authorization === `Bearer ${token}` ? ok({ results: { songs: { data: [SONG] } } }) : { status: 401, body: '' }, request),
      ],
      [/amp-api\.music\.apple\.com\/v1\/catalog\/us\/albums\?/, ok({ data: [] })],
    ]
    const mock = await start({ storefront: 'us' })
    const found = await mock.provider('search', 'apple-music').search(query, {})
    expect(found.tracks?.[0]?.id).toBe('1499378615')
    // Asked for as it is first, which the host refuses as too large; then gzipped, as bytes.
    expect(asked).toEqual([undefined, undefined, 'gzip', 'base64'])
  })

  it('finds synced lyrics with your own Media User Token, a translation as a line of its own', async () => {
    const mock = await apple({ storefront: 'us', mediaUserToken: 'mut-123', lyricsTranslation: 'es' })
    const answer = await mock.provider('lyrics', 'apple-music').find({ title: 'Stub Song', artist: 'Stub Band', album: 'Stub Album', durationS: 200 }, {})
    expect(answer).toEqual({
      status: 'found',
      synced: true,
      lines: [
        { text: 'Hello stub (oh)', startS: 1 },
        { text: 'Hola', startS: 1 },
        { text: 'Second & last line', startS: 3.5 },
      ],
    })
  })

  it('asks for no lyrics without a Media User Token, and says so when Apple refuses one', async () => {
    const mock = await apple({ storefront: 'us' })
    expect(await mock.provider('lyrics', 'apple-music').find({ title: 'Stub Song', artist: 'Stub Band' }, {})).toEqual({ status: 'none' })
    expect(asked(mock, 'lyrics')).toBe(false)
    mock.remove()
    const refused = await apple({ storefront: 'us', mediaUserToken: 'stale' })
    await expect(refused.provider('lyrics', 'apple-music').find({ title: 'Stub Song', artist: 'Stub Band' }, {})).rejects.toMatchObject({
      code: 'sign-in-required',
    })
  })

  it('fills a song with its ISRC, and reads a song link in its storefront', async () => {
    const mock = await apple({ storefront: 'us' })
    routes.push([/\/v1\/catalog\/(us|gb)\/songs\/1499378615\?/, ok({ data: [SONG] })])
    expect(await mock.provider('metadata', 'apple-music').enrich!({ title: 'Stub Song', artist: 'Stub Band', durationS: 200 }, {})).toMatchObject({
      isrc: 'USSTB2000001',
      ids: { itunes: '1499378615' },
    })
    const link = await mock.provider('links', 'apple-music').resolve('https://music.apple.com/gb/album/stub-song/1499378600?i=1499378615', {})
    expect(link).toMatchObject({ type: 'track', track: { id: '1499378615' } })
    expect(asked(mock, '/catalog/gb/songs/1499378615')).toBe(true)
  })

  /** Search finds these songs, whatever is asked. */
  const holds = (...songs: unknown[]) => routes.unshift([/v1\/catalog\/us\/search\?/, ok({ results: { songs: { data: songs } } })])

  it('never takes another version for the song', async () => {
    const mock = await apple({ storefront: 'us' })
    holds(song('1', { name: 'Stub Song (Live)' }), song('2', { name: 'Stub Song (Cake Remix)' }), song('3', { name: 'Stub Song (2022 Remaster)' }))
    routes.push(...['1', '2', '3'].map((id): [RegExp, Answer] => [new RegExp(`/catalog/us/songs/${id}\\?`), ok({ data: [song(id, {})] })]))
    const itunesId = async (title: string) => (await mock.provider('metadata', 'apple-music').enrich!({ title, artist: 'Stub Band' }, {}))?.ids?.itunes
    expect(await itunesId('Stub Song')).toBe('3')
    expect(await itunesId('Stub Song - Live')).toBe('1')
    expect(await itunesId('Stub Song (Cake Remix)')).toBe('2')
    expect(await itunesId('Stub Song (Other Remix)')).toBeUndefined()
  })

  it("says a song's genre and its album's label, but not a compilation's", async () => {
    const mock = await apple({ storefront: 'us' })
    routes.unshift([/\/catalog\/us\/albums\?/, ok({ data: [album('1499378600', 'Stub Album (Deluxe)', { releaseDate: '2020-04-01' })] })])
    routes.push([/\/catalog\/us\/songs\/1499378615\?/, ok({ data: [song('1499378615', { genreNames: ['Pop', 'Music', 'Holiday'] })] })])
    const facts = (on: string) => mock.provider('metadata', 'apple-music').enrich!({ title: 'Stub Song', artist: 'Stub Band', album: on, ids: { itunes: '1499378615' } }, {})
    expect(await facts('Stub Album')).toMatchObject({ genre: 'Pop; Holiday', label: 'Stub Records', releaseDate: '2020-04-01' })
    const elsewhere = await facts('Now 104')
    expect(elsewhere).toMatchObject({ genre: 'Pop; Holiday', releaseDate: '2020-03-20' })
    expect(elsewhere?.label).toBeUndefined()
  })

  it('finds the words of a song Apple has under another ISRC', async () => {
    const mock = await apple({ storefront: 'us', mediaUserToken: 'mut-123' })
    const wanted = { title: 'Stub Song', artist: 'Stub Band', durationS: 200, isrc: 'GBSTB2000009' }
    expect(await mock.provider('lyrics', 'apple-music').find(wanted, {})).toMatchObject({ status: 'found' })
    // Its facts are that release's, not this one's.
    expect(await mock.provider('metadata', 'apple-music').enrich!(wanted, {})).toBeNull()
  })

  it('recommends a song of each album Apple sets beside its own, the one it is named after first', async () => {
    const mock = await apple({ storefront: 'us' })
    const beach = album('2', 'Plastic Beach (Deluxe Version)', {}, [song('21', { name: 'Orchestral Intro' }), song('22', { name: 'Plastic Beach (feat. Mick Jones)' })])
    const heat = album('3', 'Heatwave - Single', {}, [song('31', { name: 'Heatwave' })])
    routes.push([/\/catalog\/us\/albums\/1499378600\/view\/you-might-also-like\?/, ok({ data: [beach, heat] })])
    const similar = (title: string) => mock.provider('recommend', 'apple-music').similarTracks!({ title, artist: 'Stub Band' }, 20, {})
    expect((await similar('Stub Song')).map((found) => found.title)).toEqual(['Plastic Beach (feat. Mick Jones)', 'Heatwave', 'Orchestral Intro'])
    expect(await similar('Another Song Entirely')).toEqual([])
  })

  it("lists every release of an artist, past Apple's first page, by what each is", async () => {
    const mock = await apple({ storefront: 'us' })
    const next = '/v1/catalog/us/artists/5/albums?offset=100'
    const artist = { id: '5', type: 'artists', attributes: { name: 'Stub Band' }, relationships: { albums: { data: [album('1', 'Stub Album')], next } } }
    routes.push([/\/artists\/5\/albums\?offset=100/, ok({ data: [album('2', 'Knights - EP'), album('3', 'Best Of', { isCompilation: true }), album('4', 'Heatwave - Single', { isSingle: true })] })], [/\/artists\/5\?/, ok({ data: [artist] })])
    const found = await mock.provider('lookup', 'apple-music').artist!('5', {})
    expect(found?.albums.map(({ id, kind }) => [id, kind])).toEqual([['1', 'album'], ['2', 'ep'], ['3', 'compilation'], ['4', 'single']])
  })
})

describe("Apple Music's page", () => {
  const drawn = async (page: string, params?: Record<string, string>) => JSON.stringify(await host!.render('page', page, { params }))

  it("shows the storefront's charts, and asks once in a while", async () => {
    const mock = await apple({ storefront: 'us' })
    routes.push([/\/catalog\/us\/charts\?/, ok(CHARTS)])
    const page = await drawn('browse')
    for (const words of ['Top albums', 'Stub Album', 'Daily Top 100', 'Top 100: Global', 'Top songs', '1. Stub Song']) expect(page).toContain(words)
    for (const words of ['Top playlists', 'City charts']) expect(page).not.toContain(words)
    // Its covers at the size drawn: every one of them is asked for at once.
    expect(page).toContain('/300x300bb.jpg')
    expect(page).toContain('/100x100bb.jpg')
    expect(page).not.toContain('1200x1200')
    const before = mock.requests.length
    expect(await drawn('browse')).toBe(page)
    expect(mock.requests).toHaveLength(before)
  })

  it("opens an album and a chart on Songstress's own page, by an id its own lookup takes, and keeps each one's link", async () => {
    const mock = await apple({ storefront: 'us' })
    routes.push([/\/catalog\/us\/charts\?/, ok(CHARTS)])
    routes.push([/\/catalog\/us\/albums\/1499378600\?/, ok({ data: [album('1499378600', 'Stub Album', {}, [SONG])] })])
    routes.push([/\/catalog\/us\/playlists\/pl\.d25f/, ok({ data: [{ ...CHART, relationships: { tracks: { data: [SONG] } } }] })])
    const page = await mock.mount('page', 'browse')
    for (const card of ['1499378600', CHART.id]) await page.press(card)
    expect(mock.navigated).toEqual([
      { catalog: 'album', source: 'apple-music', id: '1499378600' },
      { catalog: 'playlist', source: 'apple-music', id: CHART.id },
    ])
    // Nothing else of the page opens anything: a song has its link alone.
    expect(JSON.stringify(page.tree).match(/"navigate"/g)).toHaveLength(2)
    const lookup = mock.provider('lookup', 'apple-music')
    expect(await lookup.album!('1499378600', {})).toMatchObject({ id: '1499378600', tracks: [{ title: 'Stub Song' }] })
    expect(await lookup.playlist!(CHART.id, {})).toMatchObject({ id: CHART.id, tracks: [{ title: 'Stub Song' }] })
    const copied = [...JSON.stringify(page.tree).matchAll(/"text":"(https:[^"]+)"/g)].map(([, link]) => link)
    expect(copied).toEqual(['https://music.apple.com/us/album/x/1499378600', CHART.attributes.url, SONG.attributes.url])
    expect(JSON.stringify(page.tree)).toContain('To follow a playlist as it changes, copy its link')
  })

  it('leads a link kept from before 1.2.0 on, and asks Apple nothing', async () => {
    const mock = await apple({ storefront: 'us' })
    const page = await mock.mount('page', 'collection', { params: { kind: 'playlist', id: CHART.id } })
    await page.press('Open the playlist')
    expect(mock.navigated).toEqual([{ catalog: 'playlist', source: 'apple-music', id: CHART.id }])
    expect(mock.requests).toEqual([])
  })

  it("says so when Apple can't be reached", async () => {
    await apple({ storefront: 'us' })
    routes.unshift([/amp-api/, { status: 503, body: 'busy' }])
    expect(await drawn('browse')).toContain("can't be reached")
  })
})
