import { createMockHost, type MockHost } from 'songstress/testing'
import { afterEach, describe, expect, it, vi } from 'vitest'
import manifest from './songstress.json' with { type: 'json' }

// Against the SDK's mock host, given the manifest: a request to a host the
// manifest does not name is refused, as a server refuses it.

// Pages shaped as Genie's are (read from www.genie.co.kr on 2026-11-18):
// rows of <tr class="list" songid=…>, ids in its own fnViewArtist and
// fnViewAlbumLayer calls, a detail page's facts in <ul class="info-data">.

const ROW = (id: string, n: number, title: string) => `
  <tr class="list" songid="${id}">
    <td class="number">${n}</td>
    <td><a href="#" class="cover" onclick="fnViewAlbumLayer('88135998');return false;"><img src="//image.genie.co.kr/Y/IMAGE/IMG_ALBUM/088/135/998/88135998_1_600x600.JPG/dims/resize/Q_80,0" /></a></td>
    <td class="info">
      <a href="#" class="title ellipsis" title="${title}" onclick="fnPlaySong('${id};','1');return false;"><span class="icon icon-title">TITLE</span> ${title}</a>
      <a href="#" class="artist ellipsis" onclick="fnViewArtist('67872918');return false;">아이유 (<span class="t_point">IU</span>)</a>
      <a href="#" class="albumtitle ellipsis" onclick="fnViewAlbumLayer('88135998');return false;">이 별로부터</a>
    </td>
  </tr>`

const SEARCH = `<table><tbody>${ROW('116789224', 1, 'Dear my crazy soulmate')}${ROW('116789223', 2, '이 별로부터')}</tbody></table>`
const SONG = `<html><head><meta property="og:image" content="http://image.genie.co.kr/Y/IMAGE/IMG_ALBUM/088/135/998/88135998_1_600x600.JPG" /></head>
  <h2 class="name">Dear my crazy soulmate</h2>
  <ul class="info-data">
    <li><span class="attr"><img src="//image.genie.co.kr/imageg/web/detail/txt_5.png" alt="아이유 (IU)" /></span> <span class="value"><a href="#" onclick="fnGoMore('artistInfo','67872918');return false;">아이유 (IU)</a></span>
    <li><span class="attr"><img src="//image.genie.co.kr/imageg/web/detail/txt_6.png" alt="이 별로부터" /></span> <span class="value"><a href="#" onclick="fnGoMore('albumInfo','88135998');return false;">이 별로부터</a></span></li>
    <li><span class="attr"><img src="//image.genie.co.kr/imageg/web/detail/txt_8.png" alt="재생시간" /></span> <span class="value">02:36</span></li>
  </ul></html>`
const ALBUM = `<html><head><meta property="og:image" content="http://image.genie.co.kr/Y/IMAGE/IMG_ALBUM/088/135/998/88135998_1_600x600.JPG" /></head>
  <h2 class="name">이 별로부터</h2>
  <ul class="info-data">
    <li><span class="attr"><img src="x.png" alt="아티스트" /></span> <span class="value"><a href="#" onclick="fnGoMore('artistInfo','67872918');return false;">아이유 (IU)</a></span></li>
    <li><span class="attr"><img src="x.png" alt="발매일" /></span> <span class="value">2026.09.10
    </span></li>
  </ul>${SEARCH}</html>`

/** An album's item in a list: its artist, and its line of facts. */
const ITEM = (id: string, title: string, artistId: string, facts: string) => `
  <li class="list-album" >
    <a href="#" class="album-cover" onclick="fnViewAlbumLayer('${id}');return false;"><img src=" //image.genie.co.kr/Y/IMAGE/IMG_ALBUM/${id}_1_140x140.JPG/dims/resize/Q_80,0 " /></a>
    <dl class="album-info">
      <dt class="ellipsis"><a href="#" onclick="fnViewAlbumLayer('${id}');return false;">${title}</a></dt>
      <dd class="ellipsis"><a href="#" class="album-artist" onclick="fnViewArtist('${artistId}');return false;">Artist ${artistId}</a></dd>
      <dd class="desc">${facts.split('|').join('<i class="bar">|</i>')}</dd>
    </dl>
  </li>`
const ARTIST = `<html><h2 class="name">아이유 (IU)</h2><table>${SEARCH}</table></html>`
const RELEASES = [
  ITEM('5', '삐그덕 (Feat. 아이유)', '80200066', '2026.10.21|싱글/EP|1곡'),
  ITEM('4', '이 별로부터', '67872918', '2026.09.10|싱글/EP|2곡'),
  ITEM('3', '꽃갈피 셋', '67872918', '2025.05.27|싱글/EP|6곡'),
  ITEM('2', 'The Winning', '67872918', '2024.02.20|정규앨범|11곡'),
  ITEM('1', '모음', '67872918', '2020.01.01|컴필레이션|20곡'),
].join('')
const PLAYLIST = `<html><head><meta property="og:image" content="http://image.genie.co.kr/Y/IMAGE/Playlist/Channel/GENIE/PLAYLIST_1.jpg"/></head>
  <h2 class="info__title">포근한 R&amp;B</h2><p class="info__title--sub"> 눈사람 </p>
  <dl class="info__data"><dt>제작자</dt>
  <dd><a href="#">DJ 감또</a></dd><dt>곡수</dt><dd>2곡</dd></dl>${SEARCH}</html>`
const HOME = `<ul><li class="recommend type-3" ><a href="#"><div class="cover cover-main"><img src="//image.genie.co.kr/Y/IMAGE/IMG_MUZICAT/main/choice_1.jpg/dims/resize/Q_80,0" /></div></a>
  <div class="info"><a href="/playlist/detailView?plmSeq=36097"><p class="title">포근한 R&amp;B</p></a><span class="dj-name ellipsis">DJ 감또</span></div></li></ul>`

/** Genie's pages, by address: any other is a 404. */
const PAGES: [RegExp, string][] = [
  [/^https:\/\/www\.genie\.co\.kr\/search\/searchSong\?query=IU&pg=1$/, SEARCH],
  [/^https:\/\/www\.genie\.co\.kr\/detail\/songInfo\?xgnm=116789224$/, SONG],
  [/^https:\/\/www\.genie\.co\.kr\/detail\/albumInfo\?axnm=(88135998|[1-5])$/, ALBUM],
  [/^https:\/\/www\.genie\.co\.kr\/detail\/artistInfo\?xxnm=67872918$/, ARTIST],
  [/^https:\/\/www\.genie\.co\.kr\/detail\/bArtistAlbumList\?xxnm=67872918&pg=1&pgsize=100&/, RELEASES],
  [/^https:\/\/www\.genie\.co\.kr\/playlist\/detailView\?plmSeq=36097$/, PLAYLIST],
  [/^https:\/\/www\.genie\.co\.kr\/chart\/top200\?ditc=[DWM]&rtm=[YN]&pg=1$/, SEARCH],
  [/^https:\/\/www\.genie\.co\.kr\/chart\/top200\?ditc=W&rtm=N&pg=2$/, ROW('116789225', 51, 'Fifty-first')],
  [/^https:\/\/www\.genie\.co\.kr\/newest\/album$/, RELEASES],
  [/^https:\/\/www\.genie\.co\.kr\/$/, HOME],
]
/** While true, Genie answers nothing but errors. */
let down = false

let host: MockHost

async function genie(): Promise<MockHost> {
  host = createMockHost({
    manifest,
    fetch: (url) => {
      if (down) return { status: 503, body: 'busy' }
      const body = PAGES.find(([address]) => address.test(url))?.[1]
      return body === undefined ? { status: 404, body: 'not found' } : { body, headers: { 'content-type': 'text/html' } }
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

describe('the Genie port', () => {
  it("reads its search page's song rows", async () => {
    const genieMusic = await genie()
    const found = await genieMusic.provider('search', 'genie-music').search({ text: 'IU', types: ['track'], limit: 1, offset: 0 }, {})
    expect(found.tracks).toEqual([
      {
        id: '116789224',
        title: 'Dear my crazy soulmate',
        artists: ['아이유 (IU)'],
        artistId: '67872918',
        album: '이 별로부터',
        albumId: '88135998',
        coverUrl: 'https://image.genie.co.kr/Y/IMAGE/IMG_ALBUM/088/135/998/88135998_1_600x600.JPG',
        url: 'https://www.genie.co.kr/detail/songInfo?xgnm=116789224',
      },
    ])
    expect(genieMusic.requests.map((asked) => asked.request.headers?.['user-agent'])).toEqual([expect.stringMatching(/^Mozilla\/5\.0 /)])
  })

  it('opens a song and an album from their links', async () => {
    const genieMusic = await genie()
    const links = genieMusic.provider('links', 'genie-music')
    expect(await links.resolve('https://www.genie.co.kr/detail/songInfo?xgnm=116789224', {})).toMatchObject({
      type: 'track',
      track: { id: '116789224', title: 'Dear my crazy soulmate', artists: ['아이유 (IU)'], albumId: '88135998', durationS: 156 },
    })
    const album = await links.resolve('https://genie.co.kr/detail/albumInfo?axnm=88135998', {})
    if (album?.type !== 'album') throw new Error('not an album')
    expect(album.album).toMatchObject({ title: '이 별로부터', releaseDate: '2026-09-10', artistId: '67872918' })
    expect(album.album.tracks.map((t) => t.trackNumber)).toEqual([1, 2])
    expect(await genieMusic.provider('lookup', 'genie-music').track!('1', {})).toBeNull()
  })

  it("reads a cover Genie writes without its host, as its search does now", async () => {
    PAGES.unshift([/searchSong\?query=IU&pg=1$/, SEARCH.replaceAll('src="//image.genie.co.kr/', 'src="/')])
    const found = await (await genie()).provider('search', 'genie-music').search({ text: 'IU', types: ['track'], limit: 1, offset: 0 }, {})
    PAGES.shift()
    expect(found.tracks?.[0]?.coverUrl).toBe('https://image.genie.co.kr/Y/IMAGE/IMG_ALBUM/088/135/998/88135998_1_600x600.JPG')
  })

  it("lists an artist's own releases by what they are, without those they only sing on", async () => {
    const found = await (await genie()).provider('lookup', 'genie-music').artist!('67872918', {})
    expect(found?.albums?.map(({ title, kind, trackCount }) => [title, kind, trackCount])).toEqual([
      ['이 별로부터', 'single', 2],
      ['꽃갈피 셋', 'ep', 6],
      ['The Winning', 'album', 11],
      ['모음', 'compilation', 20],
    ])
    expect(found?.albums?.[0]?.coverUrl).toBe('https://image.genie.co.kr/Y/IMAGE/IMG_ALBUM/4_1_600x600.JPG')
    expect(found?.topTracks?.length).toBe(2)
  })

  it('reads a playlist and a chart as playlists, by link and again by id', async () => {
    const genieMusic = await genie()
    const links = genieMusic.provider('links', 'genie-music')
    const lookup = genieMusic.provider('lookup', 'genie-music')
    const listed = await links.resolve('https://www.genie.co.kr/playlist/detailView?plmSeq=36097', {})
    if (listed?.type !== 'playlist') throw new Error('not a playlist')
    expect(listed.playlist).toMatchObject({ id: '36097', title: '포근한 R&B', owner: 'DJ 감또', description: '눈사람', trackCount: 2 })
    expect(listed.playlist.coverUrl).toBe('https://image.genie.co.kr/Y/IMAGE/Playlist/Channel/GENIE/PLAYLIST_1.jpg')
    const chart = await links.resolve('https://www.genie.co.kr/chart/top200?ditc=W&rtm=N', {})
    if (chart?.type !== 'playlist') throw new Error('not a playlist')
    expect(chart.playlist).toMatchObject({ id: 'chart-weekly', title: 'Genie weekly chart', url: 'https://www.genie.co.kr/chart/top200?ditc=W&rtm=N' })
    expect(chart.playlist.tracks.map((song) => song.title)).toEqual(['Dear my crazy soulmate', '이 별로부터', 'Fifty-first'])
    expect(await lookup.playlist!('chart-weekly', {})).toEqual(chart.playlist)
    expect(await lookup.playlist!('chart-yearly', {})).toBeNull()
    expect(await lookup.playlist!('404', {})).toBeNull()
  })

  it.each([
    ['?ditc=D&rtm=Y', 'rtm=Y'],
    ['?ditc=D&rtm=N', 'ditc=D&rtm=N'],
    ['', 'ditc=D&rtm=Y'],
    ['?ditc=M', 'ditc=M&rtm=N'],
  ])('knows which chart "%s" names', async (query, asked) => {
    const genieMusic = await genie()
    await genieMusic.provider('links', 'genie-music').resolve(`https://www.genie.co.kr/chart/top200${query}`, {})
    expect(genieMusic.requests[0]?.url).toContain(asked)
  })
})

describe("Genie's page", () => {
  const drawn = async (page: string, params?: Record<string, string>) => JSON.stringify(await host.render('page', page, { params }))

  it('shows the charts, the new albums and the playlists, and asks Genie once in a while', async () => {
    const genieMusic = await genie()
    const page = await drawn('browse')
    for (const words of ['Genie live chart', 'New albums', 'The Winning', "Editors' playlists", 'DJ 감또', '.JPG/dims/resize/300x300']) expect(page).toContain(words)
    expect(await drawn('browse')).toBe(page)
    expect(genieMusic.requests.length).toBe(2)
  })

  it("opens each chart, album and playlist on Songstress's own page, by an id its own lookup takes, and keeps each one's link", async () => {
    const genieMusic = await genie()
    const page = await genieMusic.mount('page', 'browse')
    const charts = ['chart-live', 'chart-daily', 'chart-weekly', 'chart-monthly']
    for (const card of [...charts, '5', '4', '3', '2', '1', '36097']) await page.press(card)
    expect(genieMusic.navigated).toEqual([
      ...charts.map((id) => ({ catalog: 'playlist', source: 'genie-music', id })),
      ...['5', '4', '3', '2', '1'].map((id) => ({ catalog: 'album', source: 'genie-music', id })),
      { catalog: 'playlist', source: 'genie-music', id: '36097' },
    ])
    // Every card and row of the page was pressed.
    expect(JSON.stringify(page.tree).match(/"navigate"/g)).toHaveLength(genieMusic.navigated.length)
    const links = [...JSON.stringify(page.tree).matchAll(/"text":"(https:[^"]+)"/g)].map(([, link]) => link!)
    expect(links).toHaveLength(genieMusic.navigated.length)
    for (const [at, to] of genieMusic.navigated.entries()) {
      if (!('catalog' in to)) throw new Error("not Songstress's page of what a source finds")
      const found = await genieMusic.provider('lookup', 'genie-music')[to.catalog]!(to.id, {})
      // What the page opens is what its link opens: a chart's too.
      expect(found).toMatchObject({ id: to.id, url: links[at] })
    }
  })

  it('leads a link kept from before 1.2.0 on, and asks Genie nothing', async () => {
    const genieMusic = await genie()
    const page = await genieMusic.mount('page', 'collection', { params: { kind: 'playlist', id: 'chart-weekly' } })
    await page.press('Open the playlist')
    expect(genieMusic.navigated).toEqual([{ catalog: 'playlist', source: 'genie-music', id: 'chart-weekly' }])
    expect(genieMusic.requests).toEqual([])
  })

  it("says so when Genie can't be reached, and still offers the charts", async () => {
    await genie()
    down = true
    const page = await drawn('browse')
    expect(page).toContain("can't be reached")
    expect(page).toContain('Genie weekly chart')
    expect(page).toContain('To follow a chart or a playlist as it changes, copy its link')
  })
})
