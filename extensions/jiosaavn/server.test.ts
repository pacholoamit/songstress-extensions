import { createMockHost, type MockHost } from 'songstress/testing'
import { afterEach, describe, expect, it, vi } from 'vitest'
import manifest from './songstress.json' with { type: 'json' }

// Against the SDK's mock host, given the manifest: a request to a host the
// manifest does not name is refused, as a server refuses it.

// The JioSaavn the Mornye port's own tests stood in for (the worker's
// test_ext_real.py). Its media address is sealed with single DES under
// "38346591", as JioSaavn's web player has it:
// https://aac.saavncdn.com/123/0123456789abcdef0123456789abcdef_96.mp4
const SEALED = 'ID2ieOjCrwfgWvL5sXl4B1ImC5QfbsDyUYDE58xKVbX7cB4CopojR3eyfbQqMaX/+3AeAqKaI0cwJkTpnkR0Xxw7tS9a8Gtq'
const SONG = {
  id: 'AbCdEf12',
  title: 'Tum Hi Ho',
  subtitle: 'Arijit Singh - Aashiqui 2',
  type: 'song',
  perma_url: 'https://www.jiosaavn.com/song/tum-hi-ho/EToxUyFpcwQ',
  image: 'https://c.saavncdn.com/430/Aashiqui-2-Hindi-2013-150x150.jpg',
  language: 'hindi',
  year: '2013',
  more_info: {
    duration: '262',
    album: 'Aashiqui 2',
    album_id: '1139549',
    release_date: '2013-03-29',
    encrypted_media_url: SEALED,
    artistMap: { primary_artists: [{ id: '459320', name: 'Arijit Singh' }] },
  },
}

const UNSEALED = 'https://aac.saavncdn.com/123/0123456789abcdef0123456789abcdef_96.mp4'
/** SONG as JioSaavn lists it again: under another title, on another album. */
const again = (id: string, title: string, album: string, duration = '262') => ({ ...SONG, id, title, more_info: { ...SONG.more_info, album, duration } })
const PLAYLIST = {
  id: '1134543272',
  title: 'Hindi: India Superhits Top 50',
  type: 'playlist',
  list_count: '1',
  perma_url: 'https://www.jiosaavn.com/featured/hindi-india-superhits-top-50/zlJfJYVuyjpxWb5,FqsjKg__',
  more_info: { firstname: 'JioSaavn' },
}
const ALBUM = {
  id: '1139549',
  title: 'Aashiqui 2',
  type: 'album',
  perma_url: 'https://www.jiosaavn.com/album/aashiqui-2/-iNdCmFNV9o_',
  more_info: { song_count: '10', release_date: '2013-04-04', artistMap: { primary_artists: [{ id: '702592', name: 'Mithoon' }] } },
}
const LAUNCH = {
  charts: [PLAYLIST],
  new_albums: [ALBUM, { ...SONG, id: 'NewSong1', title: 'Humdard &amp; More' }],
  top_playlists: [],
  new_trending: [{ id: '9', title: 'A show', type: 'show' }],
  radio: [{ id: 'r', title: 'Arijit Radio', type: 'radio_station' }],
}

/** While true, JioSaavn answers nothing but errors. */
let down = false
/** JioSaavn's answers, by address: any other is a 404. */
let routes: [RegExp, unknown][] = []
let host: MockHost

async function jiosaavn(): Promise<MockHost> {
  routes = [
    [/www\.jiosaavn\.com\/api\.php\?__call=search\.getResults&/, { total: 1, results: [SONG] }],
    [/www\.jiosaavn\.com\/api\.php\?__call=song\.getDetails&.*pids=AbCdEf12/, { songs: [SONG] }],
  ]
  host = createMockHost({
    manifest,
    settings: { lang: 'hindi, english' },
    fetch: (url) => {
      if (down) return { status: 503, body: 'busy' }
      const found = routes.find(([address]) => address.test(url))
      return found ? { body: found[1] === '' ? '' : JSON.stringify(found[1]), headers: { 'content-type': 'application/json' } } : { status: 404, body: 'not found' }
    },
  })
  vi.resetModules()
  await import('./src/server')
  return host
}

afterEach(() => {
  down = false
  host.remove()
})

/** Search answers these songs, whatever is asked. */
const holds = (...songs: unknown[]) => routes.unshift([/__call=search\.getResults&/, { results: songs }])

describe('the JioSaavn port', () => {
  it('searches, in the languages the admin chose', async () => {
    const saavn = await jiosaavn()
    const found = await saavn.provider('search', 'jiosaavn').search({ text: 'tum hi ho', types: ['track'], limit: 20, offset: 0 }, {})
    expect(found.tracks?.[0]).toMatchObject({
      id: 'AbCdEf12',
      title: 'Tum Hi Ho',
      artists: ['Arijit Singh'],
      album: 'Aashiqui 2',
      durationS: 262,
      coverUrl: 'https://c.saavncdn.com/430/Aashiqui-2-Hindi-2013-500x500.jpg',
    })
    expect(saavn.requests[0]?.request.headers).toMatchObject({ 'user-agent': expect.stringMatching(/^Mozilla\/5\.0 /), cookie: expect.stringContaining('L=hindi%2Cenglish') })
  })

  it('reads a name escaped twice, and takes the picture that stands for none as none', async () => {
    const saavn = await jiosaavn()
    routes.unshift(
      [/__call=search\.getPlaylistResults&/, { results: [{ ...PLAYLIST, title: 'R&amp;amp;B Breakup ', image: 'https://c.saavncdn.com/editorial/logo/R-BBreakup_150x150.jpg' }] }],
      [
        /__call=search\.getArtistResults&/,
        {
          results: [
            { id: '1', type: 'artist', title: 'Haricharan &amp; Jonita Gandhi', image: 'https://www.jiosaavn.com/_i/3.0/artist-default-music.png' },
            { id: '2', type: 'artist', title: 'A.R. Rahman', image: 'http://c.saavncdn.com/artists/AR_Rahman_002_50x50.jpg' },
          ],
        },
      ],
    )
    const found = await saavn.provider('search', 'jiosaavn').search({ text: 'r&b', types: ['playlist', 'artist'], limit: 20, offset: 0 }, {})
    expect(found.playlists?.[0]).toMatchObject({ title: 'R&B Breakup', coverUrl: 'https://c.saavncdn.com/editorial/logo/R-BBreakup_500x500.jpg' })
    expect(found.artists?.map(({ name, imageUrl }) => ({ name, imageUrl }))).toEqual([
      { name: 'Haricharan & Jonita Gandhi', imageUrl: undefined },
      { name: 'A.R. Rahman', imageUrl: 'https://c.saavncdn.com/artists/AR_Rahman_002_500x500.jpg' },
    ])
  })

  it('finds the song to acquire, and hands out its address at the quality asked, opened', async () => {
    const download = (await jiosaavn()).provider('download', 'jiosaavn')
    expect(await download.check({ title: 'Tum Hi Ho', artist: 'Arijit Singh', durationS: 262 }, {})).toEqual({
      available: true,
      id: 'AbCdEf12',
    })
    const where = await download.locate({ id: 'AbCdEf12', quality: 'aac-320' }, {})
    expect(where?.location).toEqual({
      kind: 'file',
      url: 'https://aac.saavncdn.com/123/0123456789abcdef0123456789abcdef_320.mp4',
      container: 'm4a',
      headers: { referer: 'https://www.jiosaavn.com/' },
    })
  })

  it('takes no song that is not this one', async () => {
    const download = (await jiosaavn()).provider('download', 'jiosaavn')
    expect(await download.check({ title: 'Tum Hi Ho', artist: 'Someone Else', durationS: 262 }, {})).toEqual({ available: false })
    expect(await download.check({ title: 'Tum Hi Ho', artist: 'Arijit Singh', durationS: 200 }, {})).toEqual({ available: false })
  })

  it('reads a song link by its token', async () => {
    const saavn = await jiosaavn()
    routes.push([/__call=webapi\.get&.*token=EToxUyFpcwQ/, { songs: [SONG] }])
    const link = await saavn.provider('links', 'jiosaavn').resolve('https://www.jiosaavn.com/song/tum-hi-ho/EToxUyFpcwQ', {})
    expect(link).toMatchObject({ type: 'track', track: { id: 'AbCdEf12', title: 'Tum Hi Ho' } })
  })

  it('hands out no more than was asked for, though its first page always holds ten', async () => {
    const saavn = await jiosaavn()
    holds(...Array.from({ length: 10 }, (_, n) => again(`Song000${n}`, `Song ${n}`, 'Album')))
    const found = await saavn.provider('search', 'jiosaavn').search({ text: 'song', types: ['track'], limit: 5, offset: 0 }, {})
    expect(found.tracks?.map((track) => track.id)).toEqual(['Song0000', 'Song0001', 'Song0002', 'Song0003', 'Song0004'])
  })

  it('knows a song under the name its film gives it, and takes it from the album wanted', async () => {
    const saavn = await jiosaavn()
    const download = saavn.provider('download', 'jiosaavn')
    const song = { title: 'Tum Hi Ho (From "Aashiqui 2")', artist: 'Arijit Singh', durationS: 262 }
    holds(again('Collect1', 'Tum Hi Ho', 'Love Songs'), again('AbCdEf12', 'Tum Hi Ho', 'Aashiqui 2'))
    expect(await download.check(song, {})).toEqual({ available: true, id: 'Collect1' })
    expect(await download.check({ ...song, album: 'Aashiqui 2' }, {})).toEqual({ available: true, id: 'AbCdEf12' })
    // Another version is another recording, however alike the rest.
    holds(again('Remix001', 'Tum Hi Ho (Remix)', 'Aashiqui 2'))
    expect(await download.check(song, {})).toEqual({ available: false })
  })

  it('searches again without what a title says in brackets', async () => {
    const saavn = await jiosaavn()
    routes = [[/search\.getResults&.*q=Tum(?:%20|\+)Hi(?:%20|\+)Ho(?:%20|\+)Arijit/, { results: [SONG] }]]
    const found = await saavn.provider('download', 'jiosaavn').check({ title: 'Tum Hi Ho (feat. Mithoon)', artist: 'Arijit Singh', durationS: 262 }, {})
    expect(found).toEqual({ available: true, id: 'AbCdEf12' })
    expect(saavn.requests).toHaveLength(2)
  })

  it('recommends what JioSaavn relates to a song, by the names a library has them under', async () => {
    const saavn = await jiosaavn()
    routes.push([/__call=reco\.getreco&.*ctx=android.*pid=AbCdEf12/, { AbCdEf12: [again('Other001', 'Humdard (From &quot;Ek Villain&quot;)', 'Ek Villain')] }])
    const recommend = saavn.provider('recommend', 'jiosaavn')
    const found = await recommend.similarTracks!({ title: 'Tum Hi Ho', artist: 'Arijit Singh' }, 20, {})
    expect(found).toEqual([expect.objectContaining({ title: 'Humdard', artist: 'Arijit Singh', album: 'Ek Villain', durationS: 262 })])
    expect(await recommend.similarTracks!({ title: 'Something Else', artist: 'Arijit Singh' }, 20, {})).toEqual([])
  })

  it("reads an artist's life, and says a release of one song is a single", async () => {
    const saavn = await jiosaavn()
    const bio = JSON.stringify([{ text: 'He sings "softly" &amp; well.', sequence: 1 }, { text: 'More.', sequence: 2 }])
    const single = { ...ALBUM, id: '2', title: 'Bandeya', more_info: { ...ALBUM.more_info, song_count: '1' } }
    routes.push([/artist\.getArtistPageDetails&.*artistId=459320/, { artistId: '459320', name: 'Arijit Singh', bio, topAlbums: [ALBUM, single], topSongs: [SONG] }])
    const artist = await saavn.provider('lookup', 'jiosaavn').artist!('459320', {})
    expect(artist?.biography).toBe('He sings "softly" & well.')
    expect(artist?.albums.map(({ title, kind }) => [title, kind])).toEqual([['Aashiqui 2', 'album'], ['Bandeya', 'single']])
  })

  it('names the composer where a film names nobody else, and takes an empty answer for nothing there', async () => {
    const saavn = await jiosaavn()
    const score = { ...ALBUM, title: 'Avengers:  Doomsday', more_info: { artistMap: { primary_artists: [], artists: [{ name: 'Alan Silvestri', role: 'music' }, { name: 'Alan Silvestri', role: 'music' }, { name: 'An Actor', role: 'starring' }] } } }
    routes.push([/webapi\.get&.*token=here_/, { ...score, list: [] }], [/webapi\.get&.*token=gone_/, ''])
    const links = saavn.provider('links', 'jiosaavn')
    expect(await links.resolve('https://www.jiosaavn.com/album/avengers-doomsday/here_', {})).toMatchObject({ album: { title: 'Avengers: Doomsday', artists: ['Alan Silvestri'] } })
    expect(await links.resolve('https://www.jiosaavn.com/album/nothing/gone_', {})).toBeNull()
  })

  it('auditions a song, and says a failure of JioSaavn is one', async () => {
    const saavn = await jiosaavn()
    const played = await saavn.provider('play', 'jiosaavn').resolve({ id: 'AbCdEf12', title: 'Tum Hi Ho', artists: ['Arijit Singh'] }, {})
    expect(played).toMatchObject({ url: UNSEALED.replace('_96', '_160'), container: 'm4a' })
    down = true
    await expect(saavn.provider('search', 'jiosaavn').search({ text: 'x', types: ['track'], limit: 5, offset: 0 }, {})).rejects.toThrow()
  })
})

describe("JioSaavn's page", () => {
  const drawn = async (page: string, params?: Record<string, string>) => JSON.stringify(await host.render('page', page, { params }))

  it('shows its charts and new releases, and asks once in a while', async () => {
    const saavn = await jiosaavn()
    routes.push([/__call=webapi\.getLaunchData&/, LAUNCH])
    const page = await drawn('browse')
    for (const words of ['Top charts', 'India Superhits Top 50', '"1 song"', 'New releases', 'Aashiqui 2', 'Humdard & More']) expect(page).toContain(words)
    // Nothing for a part that is empty, nor for what Songstress can't open.
    for (const words of ["Editors' picks", 'Trending now', 'Arijit Radio']) expect(page).not.toContain(words)
    expect(await drawn('browse')).toBe(page)
    expect(saavn.requests).toHaveLength(1)
  })

  it("opens an album and a chart on Songstress's own page, by an id its own lookup takes, and keeps each one's link", async () => {
    const saavn = await jiosaavn()
    routes.push([/__call=webapi\.getLaunchData&/, LAUNCH])
    routes.push([/content\.getAlbumDetails&.*albumid=1139549/, { ...ALBUM, list: [SONG] }], [/playlist\.getDetails&.*listid=1134543272/, { ...PLAYLIST, list: [SONG] }])
    const page = await saavn.mount('page', 'browse')
    for (const row of ['playlist-1134543272', 'album-1139549']) await page.press(row)
    expect(saavn.navigated).toEqual([
      { catalog: 'playlist', source: 'jiosaavn', id: '1134543272' },
      { catalog: 'album', source: 'jiosaavn', id: '1139549' },
    ])
    // Nothing else of the page opens anything: a song has its link alone.
    expect(JSON.stringify(page.tree).match(/"navigate"/g)).toHaveLength(2)
    const lookup = saavn.provider('lookup', 'jiosaavn')
    expect(await lookup.playlist!('1134543272', {})).toMatchObject({ id: '1134543272', tracks: [{ title: 'Tum Hi Ho' }] })
    expect(await lookup.album!('1139549', {})).toMatchObject({ id: '1139549', tracks: [{ title: 'Tum Hi Ho' }] })
    const copied = [...JSON.stringify(page.tree).matchAll(/"text":"(https:[^"]+)"/g)].map(([, link]) => link)
    expect(copied).toEqual([PLAYLIST.perma_url, ALBUM.perma_url, SONG.perma_url])
    expect(JSON.stringify(page.tree)).toContain('To follow a playlist as it changes, copy its link')
    expect(saavn.requests.every(({ url }) => url.startsWith('https://www.jiosaavn.com/'))).toBe(true)
  })

  it('leads a link kept from before 1.2.0 on, and asks JioSaavn nothing', async () => {
    const saavn = await jiosaavn()
    const page = await saavn.mount('page', 'collection', { params: { kind: 'album', id: '1139549' } })
    await page.press('Open the album')
    expect(saavn.navigated).toEqual([{ catalog: 'album', source: 'jiosaavn', id: '1139549' }])
    expect(saavn.requests).toEqual([])
  })

  it("says so when JioSaavn can't be reached", async () => {
    await jiosaavn()
    down = true
    expect(await drawn('browse')).toContain("can't be reached")
  })
})
