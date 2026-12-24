import { createMockHost, type MockHost } from 'songstress/testing'
import { afterEach, describe, expect, it, vi } from 'vitest'
import manifest from './songstress.json' with { type: 'json' }
import { artistLikeness, sameTitle } from './src/match'

// Against the SDK's mock host, given the manifest: a request to a host the
// manifest does not name is refused, as a server refuses it.

// What Melon answered on 2026-12-24, cut down to what is read of it, each
// song's lyrics to a line or two that are no song's. A search is a page of
// rows, <li class="list_item …>, from m.app.melon.com; the rest is JSON from
// m2.melon.com, its {response}, or a {notification} when there is nothing.

interface RowOf {
  song?: [id: string, title: string]
  album: [id: string, title: string]
  /** As the row's own fields have them: ids by ",", names by ", ". */
  artists: [ids: string, names: string]
  image?: string
  adult?: boolean
  date?: string
}

const IMAGES = 'cdnimg.melon.co.kr/cm2/album/images'

/** A row of the songs a search finds, or of its albums. */
const ROW = ({ song, album, artists, image = '111/27/145/11127145_20231213133532_500.jpg?42f8389c13de0f5f8e4c722bbb0d4bd7', adult = false, date }: RowOf) => `
  <li class="list_item"
      d-albumId="${album[0]}"
      d-albumImage="//${IMAGES}/${image}/melon/resize/144/optimize/90"
      d-albumName="${album[1]}"
      d-artistName="${artists[1].replaceAll('‚', ',')}"
      ${song ? `d-songId="${song[0]}" d-songName="${song[1]}"` : ''}
      ontouchstart="touchStartHandler(event, 'song', this);">
    <div class="thumb"><span class="img" style="background-image: url('//${IMAGES}/${image}/melon/resize/144/optimize/90');"></span></div>
    <p class="title ellipsis">${(song ?? album)[1]}</p>
    <span class="name ellipsis"><span class="word_point">${artists[1]}</span></span>
    ${date ? `<div class="bottom"><span class="date">${date}</span></div>` : ''}
    ${song ? `<input type="checkbox" name="songid" value="${song[0]}" style="display:none;" /> <input type="hidden" name="adultFlg" value="${adult}" />` : ''}
    <input type="hidden" name="artistId" value="${artists[0]}" /> <input type="hidden" name="artistName" value="${artists[1]}" />
    <input type="hidden" name="albumId" value="${album[0]}" />
  </li>`
const LIST = (rows: string[]) => `<ul class="service_list list_music"><input type ="hidden" name="menuId" value="1000000302"/>${rows.join('')}</ul>`
const NOTHING = `<div class="wrapper search_total"><div class="error"><h1 class="title">검색 결과가 없습니다.</h1></div></div>`

const NEWJEANS: [string, string] = ['3114174', 'NewJeans']
const OMG: [string, string] = ['11127145', 'NewJeans &#039;OMG&#039;']
const DITTO = ROW({ song: ['35945927', 'Ditto'], album: OMG, artists: NEWJEANS })
const SONGS = LIST([
  DITTO,
  // Two artists, one of their names with the hard spaces a row writes.
  ROW({ song: ['36826657', 'GODS'], album: ['11333953', '2023 리그 오브 레전드 월드 챔피언십 주제곡'], artists: ['3114174,2006592', 'NewJeans, League\u00a0of\u00a0Legends'] }),
  // One artist with a comma of their own.
  ROW({ song: ['30537457', 'See You Again'], album: ['10076357', 'Flower Boy'], artists: ['540860', 'Tyler‚\u00a0The\u00a0Creator'] }),
  // For adults alone, and by nobody Melon names.
  ROW({ song: ['32847131', 'WAP (feat. Megan Thee Stallion)'], album: ['10473838', 'WAP'], artists: ['', ''], adult: true }),
])
const ALBUMS = LIST([
  ROW({ album: ['11402714', '마이데몬 OST Special All Track'], artists: ['2727', 'Various Artists'], date: '2024.01.20', image: '114/02/714/11402714_20240119135144_500.jpg' }),
  ROW({ album: ['11011565', 'NewJeans 1st EP &#039;New Jeans&#039;'], artists: NEWJEANS, date: '2022.08.01' }),
])
const ARTISTS = `<ul><li class="list_item mlog_without_page_change" data="LOG_PRT_CODE=1"
  d-artistId="3114174"
  d-artistName="NewJeans"
  d-artistImage="//cdnimg.melon.co.kr/cm2/artistcrop/images/031/14/174/3114174_20260814095142_300.jpg?YUV444/melon/resize/130"
  onclick="goDetail('artist','3114174');"><p class="title ellipsis"><span class="word_point">NewJeans</span></p></li></ul>`

const PEOPLE = (...people: [id: string, name: string][]) => people.map(([ARTISTID, ARTISTNAME]) => ({ ARTISTID, ARTISTNAME }))
const SONG = (SONGID: string, SONGNAME: string, more: object = {}) => ({
  SONGID,
  SONGNAME,
  ALBUMID: '11127145',
  ALBUMNAME: "NewJeans 'OMG'",
  ARTISTLIST: PEOPLE(NEWJEANS),
  PLAYTIME: '186',
  ISADULT: false,
  ISSERVICE: true,
  ISSUEDATE: '2022.12.19',
  ALBUMIMGLARGE: `https://${IMAGES}/111/27/145/11127145_20231213133532_500.jpg?42f8389c13de0f5f8e4c722bbb0d4bd7/melon/optimize/90`,
  ...more,
})
const RELEASE = (ALBUMID: string, ALBUMNAME: string, SONGCNT: string, more: object = {}) => ({
  ALBUMID,
  ALBUMNAME,
  ARTISTLIST: PEOPLE(NEWJEANS),
  ISSUEDATE: '2023.01.02',
  SONGCNT,
  ALBUMIMGLARGE: `https://${IMAGES}/${ALBUMID}_1000.jpg?42f8389c13de0f5f8e4c722bbb0d4bd7`,
  ...more,
})
const VARIOUS = { ARTISTLIST: PEOPLE(['2727', 'Various Artists']) }
const WAP = { ALBUMID: '10473838', ALBUMNAME: 'WAP', ARTISTLIST: PEOPLE(['1760379', 'Cardi B']), PLAYTIME: '188', ISSUEDATE: '2020.08.07' }
const GONE = { notification: { actionType: 'NA2100', message: '삭제된 콘텐츠 입니다.' } }

/** What m2.melon.com answers, by address. */
const ANSWERS: Record<string, object> = {
  'v5/song/info.json?songId=35945927': {
    response: {
      SONGINFO: SONG('35945927', 'Ditto'),
      ALBUMINFO: RELEASE('11127145', "NewJeans 'OMG'", '2'),
      ARTISTLIST: [{ ...PEOPLE(NEWJEANS)[0], ARTISTIMG: 'https://cdnimg.melon.co.kr/cm2/artistcrop/images/031/14/174/3114174_20260814095142_500.jpg?YUV444/melon/resize/100' }],
      LYRIC: 'The first line \n\nThe third line\n',
    },
  },
  'v5/song/info.json?songId=37138643': { response: { SONGINFO: SONG('37138643', '우리의 밤은 당신의 낮보다 아름답다'), ALBUMINFO: RELEASE('11402714', '마이데몬 OST', '65', VARIOUS), LYRIC: '' } },
  'v5/song/info.json?songId=32847131': { response: { SONGINFO: SONG('32847131', 'WAP (feat. Megan Thee Stallion)', { ...WAP, ISADULT: true }), LYRIC: '' } },
  'v5/song/info.json?songId=32937867': { response: { SONGINFO: SONG('32937867', 'WAP (feat. Megan Thee Stallion)', WAP), LYRIC: 'A line with an xxxxxx in it' } },
  'v5/song/info.json?songId=33239419': { response: { SONGINFO: SONG('33239419', 'Celebrity', { ARTISTLIST: PEOPLE(['261143', '아이유']), PLAYTIME: '196' }), LYRIC: '첫 줄' } },
  'v5/song/info.json?songId=1': GONE,
  'v5/song/info.json?songId=2': { notification: { actionType: 'NA9999', message: '잠시 후 다시 이용해 주세요.' } },
  'v3/album/info.json?albumId=11402714': { response: { ALBUMINFO: RELEASE('11402714', '마이데몬 OST Special All Track', '65', { ...VARIOUS, ISSUEDATE: '2024.01.20' }), ALBUMTYPE: 'OST' } },
  'v2/album/song/list.json?albumId=11402714': {
    response: {
      CDLIST: [
        { CDNO: '1', SONGLIST: [SONG('37138643', '우리의 밤은 당신의 낮보다 아름답다', { PLAYTIME: '193', TRACKNO: '1', ISSUEDATE: '-' })] },
        { CDNO: '2', SONGLIST: [SONG('37138646', 'Don_t Know', { PLAYTIME: '236', TRACKNO: '2', ISSUEDATE: '-', ARTISTLIST: PEOPLE(['4299', '박석원'], ['896016', '주지훈']) })] },
      ],
    },
  },
  // A song that is on the disc alone: no length, and not on Melon to hear.
  'v3/album/info.json?albumId=12416346': { response: { ALBUMINFO: RELEASE('12416346', 'Panorama : The Best of TAEYEON', '24'), ALBUMTYPE: '베스트' } },
  'v2/album/song/list.json?albumId=12416346': { response: { CDLIST: [{ CDNO: '1', SONGLIST: [SONG('600604858', '인사 (Panorama) (CD Only)', { PLAYTIME: '', ISSERVICE: false, TRACKNO: '24' })] }] } },
  'v3/album/info.json?albumId=1': GONE,
  'v2/album/song/list.json?albumId=1': { notification: { actionType: 'NA4000', message: '목록이 없습니다.' }, response: { MENUID: '1000000461' } },
  'v1/artist/detail/info.json?artistId=3114174': { response: { ARTISTID: '3114174', ARTISTNAME: 'NewJeans', INTRO: '2022년 7월 22일 데뷔한 걸그룹이다.\n' } },
  'v1/artist/music/albumList.json?artistId=3114174&startIndex=1&pageSize=100': {
    response: {
      ALBUMLIST: [
        RELEASE('11514014', 'Supernatural', '4'),
        RELEASE('11402714', '마이데몬 OST Special All Track', '65', VARIOUS),
        RELEASE('11386275', 'NJWMX', '12'),
        RELEASE('14409879', 'GODS', '1', { ARTISTLIST: PEOPLE(['2006592', 'League of Legends'], NEWJEANS), ISSUEDATE: '2023.00.00' }),
      ],
    },
  },
  'v2/artist/music/songList.json?artistId=3114174&orderBy=POP&startIndex=1&pageSize=50': {
    // The first is another's, with this artist as its guest: the picture is on a song of their own.
    response: { SONGLIST: [SONG('1', 'Zero', { ARTISTLIST: PEOPLE(['9', 'Someone Else']) }), SONG('35945927', 'Ditto'), SONG('35454426', 'Hype Boy')] },
  },
  // One Melon has only on others' albums, with no song of its own.
  'v1/artist/detail/info.json?artistId=7': { response: { ARTISTNAME: '참여만', INTRO: '' } },
  'v1/artist/music/albumList.json?artistId=7&startIndex=1&pageSize=100': { response: { ALBUMLIST: [RELEASE('2166817', '2012 Nominees', '30', { ...VARIOUS, ISSUEDATE: '' })] } },
  'v2/artist/music/songList.json?artistId=7&orderBy=POP&startIndex=1&pageSize=50': { response: {} },
  'v1/artist/detail/info.json?artistId=1': { notification: { actionType: 'NA4000', message: '상세 정보가 없습니다.' } },
}

/** What a search answers, by its address: any other finds nothing. */
const FOUND: Record<string, string> = {
  'searchsong_list.htm?keyword=NewJeans&startIndex=1&pageSize=20': SONGS,
  'searchalbum_list.htm?keyword=NewJeans&startIndex=1&pageSize=20': ALBUMS,
  'searchartist_list.htm?keyword=NewJeans&startIndex=1&pageSize=20': ARTISTS,
  'searchsong_list.htm?keyword=%25EC%259E%25A5&startIndex=41&pageSize=20': LIST([DITTO]),
  'searchsong_list.htm?keyword=garbled&startIndex=1&pageSize=20': '<html><title>점검 중</title></html>',
  'searchsong_list.htm?keyword=rewritten&startIndex=1&pageSize=20': SONGS.replaceAll('d-songId', 'data-song'),
}

let host: MockHost

async function melon(found: Record<string, string> = {}): Promise<MockHost> {
  const pages = { ...FOUND, ...found }
  host = createMockHost({
    manifest,
    fetch: (url) => {
      const [, page = ''] = url.split('https://m.app.melon.com/search/mobile4web/')
      if (page) return { body: pages[page] ?? NOTHING, headers: { 'content-type': 'text/html' } }
      const answer = ANSWERS[url.replace('https://m2.melon.com/m6/', '')]
      return answer ? { body: JSON.stringify(answer) } : { status: 500, body: '{"message":"NullPointerException"}' }
    },
  })
  vi.resetModules()
  await import('./src/server')
  return host
}

afterEach(() => host.remove())

describe('Melon Music, searched', () => {
  const NEW_JEANS = { text: 'NewJeans', types: ['track', 'album', 'artist'] as ('track' | 'album' | 'artist')[], limit: 20, offset: 0 }

  it('reads a song row: who is on it, its album, its cover', async () => {
    const mock = await melon()
    const { tracks = [] } = await mock.provider('search', 'melon-music').search(NEW_JEANS, {})
    expect(tracks[0]).toEqual({
      id: '35945927',
      title: 'Ditto',
      artists: ['NewJeans'],
      artistId: '3114174',
      album: "NewJeans 'OMG'",
      albumId: '11127145',
      explicit: false,
      coverUrl: 'https://cdnimg.melon.co.kr/cm2/album/images/111/27/145/11127145_20231213133532_500.jpg',
      url: 'https://m2.melon.com/song/detail.htm?songId=35945927',
    })
    expect(tracks.map(({ artists, artistId, explicit }) => [artists, artistId, explicit])).toEqual([
      [['NewJeans'], '3114174', false],
      [['NewJeans', 'League of Legends'], '3114174', false],
      [['Tyler, The Creator'], '540860', false],
      [[], undefined, true],
    ])
  })

  it('reads its albums and artists, and gives "Various Artists" no page', async () => {
    const { albums, artists } = await (await melon()).provider('search', 'melon-music').search(NEW_JEANS, {})
    expect(albums?.map(({ title, artists: by, artistId, kind, releaseDate }) => [title, by, artistId, kind, releaseDate])).toEqual([
      ['마이데몬 OST Special All Track', ['Various Artists'], undefined, 'compilation', '2024-01-20'],
      ["NewJeans 1st EP 'New Jeans'", ['NewJeans'], '3114174', undefined, '2022-08-01'],
    ])
    expect(albums?.[0]?.url).toBe('https://m2.melon.com/album/music.htm?albumId=11402714')
    expect(artists).toEqual([
      {
        id: '3114174',
        name: 'NewJeans',
        imageUrl: 'https://cdnimg.melon.co.kr/cm2/artistcrop/images/031/14/174/3114174_20260814095142_300.jpg',
        url: 'https://m2.melon.com/artist/detail.htm?artistId=3114174',
      },
    ])
  })

  it('asks for Korean words as Melon reads them, the page wanted, and names no browser', async () => {
    const mock = await melon()
    const { tracks, albums } = await mock.provider('search', 'melon-music').search({ text: '장', types: ['track'], limit: 20, offset: 40 }, {})
    expect(tracks?.map((song) => song.title)).toEqual(['Ditto'])
    expect(albums).toBeUndefined()
    expect(mock.requests.length).toBe(1)
    expect(Object.keys(mock.requests[0]?.request.headers ?? {})).toEqual(['accept-language'])
  })

  it('tells nothing found from a page that is no search', async () => {
    const search = (await melon()).provider('search', 'melon-music')
    expect(await search.search({ text: 'qzxv', types: ['track'], limit: 20, offset: 0 }, {})).toMatchObject({ tracks: [] })
    for (const text of ['garbled', 'rewritten']) {
      await expect(search.search({ text, types: ['track'], limit: 20, offset: 0 }, {})).rejects.toMatchObject({ code: 'unavailable' })
    }
  })
})

describe('Melon Music, by id and by link', () => {
  it("opens a song, with its album's artist where that is another", async () => {
    const lookup = (await melon()).provider('lookup', 'melon-music')
    expect(await lookup.track!('35945927', {})).toMatchObject({
      title: 'Ditto',
      durationS: 186,
      releaseDate: '2022-12-19',
      coverUrl: 'https://cdnimg.melon.co.kr/cm2/album/images/11127145_1000.jpg',
      albumArtist: undefined,
    })
    expect(await lookup.track!('37138643', {})).toMatchObject({ artists: ['NewJeans'], albumArtist: 'Various Artists' })
  })

  it('opens an album of two discs, each song with its place', async () => {
    const album = await (await melon()).provider('lookup', 'melon-music').album!('11402714', {})
    expect(album).toMatchObject({ title: '마이데몬 OST Special All Track', kind: 'compilation', trackCount: 65, releaseDate: '2024-01-20', artistId: undefined })
    expect(album?.tracks.map(({ discNumber, trackNumber, artists, albumArtist, durationS, releaseDate }) => [discNumber, trackNumber, artists, albumArtist, durationS, releaseDate])).toEqual([
      [1, 1, ['NewJeans'], 'Various Artists', 193, '2024-01-20'],
      [2, 2, ['박석원', '주지훈'], 'Various Artists', 236, '2024-01-20'],
    ])
  })

  it('keeps a song that is on the disc alone, without a length', async () => {
    const album = await (await melon()).provider('lookup', 'melon-music').album!('12416346', {})
    expect(album?.kind).toBe('compilation')
    expect(album?.tracks).toMatchObject([{ title: '인사 (Panorama) (CD Only)', trackNumber: 24, durationS: undefined }])
  })

  it('opens an artist: a picture, what they released, their most played songs', async () => {
    const lookup = (await melon()).provider('lookup', 'melon-music')
    const artist = await lookup.artist!('3114174', {})
    expect(artist).toMatchObject({
      name: 'NewJeans',
      biography: '2022년 7월 22일 데뷔한 걸그룹이다.',
      imageUrl: 'https://cdnimg.melon.co.kr/cm2/artistcrop/images/031/14/174/3114174_20260814095142_500.jpg',
    })
    expect(artist?.albums.map(({ title, kind, releaseDate }) => [title, kind, releaseDate])).toEqual([
      ['Supernatural', 'ep', '2023-01-02'],
      ['NJWMX', 'album', '2023-01-02'],
      ['GODS', 'single', '2023'],
    ])
    expect(artist?.topTracks?.map((song) => song.title)).toEqual(['Zero', 'Ditto', 'Hype Boy'])
    const guest = await lookup.artist!('7', {})
    expect(guest).toMatchObject({ name: '참여만', imageUrl: undefined, biography: undefined, topTracks: [] })
    expect(guest?.albums).toMatchObject([{ title: '2012 Nominees', kind: 'compilation', releaseDate: undefined }])
  })

  it('answers null for what Melon has not or has no more, and fails when it says anything else', async () => {
    const mock = await melon()
    const lookup = mock.provider('lookup', 'melon-music')
    expect(await lookup.track!('1', {})).toBeNull()
    expect(await lookup.album!('1', {})).toBeNull()
    expect(await lookup.artist!('1', {})).toBeNull()
    const asked = mock.requests.length
    expect(await lookup.artist!('2727', {})).toBeNull()
    expect(await lookup.track!('../m6', {})).toBeNull()
    expect(mock.requests.length).toBe(asked)
    await expect(lookup.track!('2', {})).rejects.toMatchObject({ code: 'unavailable' })
  })

  it.each([
    ['https://www.melon.com/song/detail.htm?songId=35945927', { type: 'track', track: { title: 'Ditto' } }],
    ['https://m2.melon.com/album/music.htm?albumId=11402714&ref=copyurl', { type: 'album', album: { id: '11402714' } }],
    ['https://www.melon.com/artist/timeline.htm?artistId=3114174', { type: 'artist', artist: { name: 'NewJeans' } }],
  ])('opens %s', async (url, opened) => {
    expect(await (await melon()).provider('links', 'melon-music').resolve(url, {})).toMatchObject(opened)
  })

  it.each(['https://www.melon.com/chart/index.htm', 'https://www.melon.com/song/detail.htm', 'https://www.melon.com/song/detail.htm?songId=1', 'melon'])('opens nothing for %s', async (url) => {
    expect(await (await melon()).provider('links', 'melon-music').resolve(url, {})).toBeNull()
  })
})

describe('the lyrics on Melon Music', () => {
  const songs = (words: string, ...rows: string[]) => ({ [`searchsong_list.htm?keyword=${words}&startIndex=1&pageSize=25`]: LIST(rows) })
  const CARDI: [string, string] = ['1760379', 'Cardi\u00a0B']
  const NONE = { status: 'none' }

  it("are a song's own lines, a blank one kept", async () => {
    const mock = await melon(songs('NewJeans%2520Ditto', DITTO))
    expect(await mock.provider('lyrics', 'melon-music').find({ title: 'Ditto', artist: 'NewJeans', durationS: 185.4 }, {})).toEqual({
      status: 'found',
      synced: false,
      lines: [{ text: 'The first line' }, { text: '' }, { text: 'The third line' }],
    })
  })

  it("are no other recording's, whatever Melon finds first", async () => {
    const REMIX = ROW({ song: ['35945927', 'Ditto (250 Remix)'], album: OMG, artists: NEWJEANS })
    const COVER = ROW({ song: ['35945927', 'Ditto'], album: OMG, artists: ['9', 'Someone Else'] })
    const lyrics = (await melon(songs('NewJeans%2520Ditto', REMIX, COVER))).provider('lyrics', 'melon-music')
    expect(await lyrics.find({ title: 'Ditto', artist: 'NewJeans', durationS: 186 }, {})).toEqual(NONE)
    expect(host.requests.length).toBe(1)
    host.remove()
    const longer = (await melon(songs('NewJeans%2520Ditto', DITTO))).provider('lyrics', 'melon-music')
    expect(await longer.find({ title: 'Ditto', artist: 'NewJeans', durationS: 240 }, {})).toEqual(NONE)
  })

  it('are found where Melon writes the artist in Korean, when the length agrees', async () => {
    const CELEBRITY = ROW({ song: ['33239419', 'Celebrity'], album: ['10554246', 'LILAC'], artists: ['261143', '아이유'] })
    const lyrics = (await melon(songs('IU%2520Celebrity', CELEBRITY))).provider('lyrics', 'melon-music')
    expect(await lyrics.find({ title: 'Celebrity', artist: 'IU', durationS: 195.6 }, {})).toMatchObject({ status: 'found' })
    expect(await lyrics.find({ title: 'Celebrity', artist: 'IU', durationS: 200 }, {})).toEqual(NONE)
    expect(await lyrics.find({ title: 'Celebrity', artist: 'IU' }, {})).toEqual(NONE)
  })

  it.each([
    ['Into The New World', '다시 만난 세계 (Into The New World)', true],
    ['다시 만난 세계', '다시 만난 세계 (Into The New World)', true],
    ['에잇(Prod.&Feat. SUGA of BTS)', '에잇 (Prod. & Feat. SUGA of BTS)', true],
    ['LOVE DIVE (English Version)', 'LOVE DIVE (English Ver.)', true],
    ['Ditto (Instrumental)', 'Ditto (Inst.)', true],
    // Another recording, or other words, though every Korean letter is the same.
    ['봄날', '봄날 (Inst.)', false],
    ['피 땀 눈물', '피 땀 눈물 (Japanese Ver.)', false],
    ['Ditto', 'Ditto (250 Remix)', false],
    // One script agrees and the other does not, or there is none to compare.
    ['사랑 (Intro)', '이별 (Intro)', false],
    ['eight', '에잇', false],
  ])('take "%s" and "%s" for one title: %s', (wanted, offered, same) => {
    expect(sameTitle(wanted, offered)).toBe(same)
  })

  it.each([
    ['TAEYEON', ['태연 (TAEYEON)'], 'same'],
    ['NewJeans & League of Legends', ['League of Legends', 'NewJeans'], 'same'],
    ['ZICO feat. IU', ['지코 (ZICO)'], 'same'],
    ['IU', ['아이유'], 'unknown'],
    ['NewJeans', ['aespa'], 'other'],
    ['NewJeans', [], 'other'],
  ])('take "%s" for %j: %s', (credit, offered, likeness) => {
    expect(artistLikeness(credit, offered)).toBe(likeness)
  })

  it("are never a clean edit's, its words crossed out", async () => {
    const rows = ['32847131', '32937867'].map((id) => ROW({ song: [id, 'WAP (feat. Megan Thee Stallion)'], album: ['10473838', 'WAP'], artists: CARDI }))
    const lyrics = (await melon(songs('Cardi%2520B%2520WAP', ...rows))).provider('lyrics', 'melon-music')
    expect(await lyrics.find({ title: 'WAP (feat. Megan Thee Stallion)', artist: 'Cardi B', durationS: 187.5 }, {})).toEqual(NONE)
    expect(host.requests.length).toBe(3)
  })
})
