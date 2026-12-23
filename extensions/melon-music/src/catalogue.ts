// Melon Music's catalogue: its songs, albums and artists, by search, by id
// or by link, and the words its page of a song carries.
//
// Written for Songstress from what Melon's own pages for a phone read. A
// search is a page of m.app.melon.com, each of whose rows says what it lists
// in attributes and hidden fields (d-songId, songName, artistId); a song, an
// album and an artist are the JSON the pages of m2.melon.com are made from.
// Nothing is asked of www.melon.com, the pages for a computer: they did not
// answer from outside Korea when this was written.

import {
  fetchJson,
  fetchText,
  htmlToText,
  parseUrl,
  ProviderFailure,
  queryString,
  urlParam,
  type CatalogAlbum,
  type CatalogAlbumDetail,
  type CatalogArtist,
  type CatalogArtistDetail,
  type CatalogTrack,
  type LinkResult,
  type SearchQuery,
  type SearchResults,
} from 'songstress/server'

const SITE = 'https://m2.melon.com'
const SEARCH = 'https://m.app.melon.com/search/mobile4web'

/** No browser is named: Melon sends one for a computer on to
 * www.melon.com, and answers a client that says it is none. */
const HEADERS = { 'accept-language': 'ko-KR,ko;q=0.9,en;q=0.8' }

/** Who Melon credits a compilation to: a name with no page of its own. */
const VARIOUS_ARTISTS = '2727'

// ── what Melon answers ──────────────────────────────────────────────────────

interface Person {
  ARTISTID: string
  ARTISTNAME: string
  ARTISTIMG?: string
}

interface Song {
  SONGID: string
  SONGNAME: string
  ALBUMID?: string
  ALBUMNAME?: string
  ARTISTLIST?: Person[]
  ALBUMIMGLARGE?: string
  ISSUEDATE?: string
  /** In seconds; "" for one that is on the disc alone. */
  PLAYTIME?: string
  /** For adults alone, which is how Korea marks explicit words. */
  ISADULT?: boolean
  TRACKNO?: string
}

interface Release {
  ALBUMID: string
  ALBUMNAME: string
  ARTISTLIST?: Person[]
  ALBUMIMGLARGE?: string
  ISSUEDATE?: string
  SONGCNT?: string
}

interface Answer<T> {
  response?: T
  /** What a page shows instead, when there is nothing to answer with. */
  notification?: { actionType?: string }
}

/** How Melon says there is no such thing: "deleted content", "no details". */
const NO_SUCH_THING = ['NA2100', 'NA4000']

/** What m2.melon.com answers a page of its own, or null when it has no such thing. */
async function ask<T>(path: string, params: Record<string, string | number>): Promise<T | null> {
  const answer = await fetchJson<Answer<T> | null>(`${SITE}/m6/${path}?${queryString(params)}`, { headers: HEADERS })
  if (answer?.response) return answer.response
  const said = answer?.notification?.actionType ?? ''
  if (NO_SUCH_THING.includes(said)) return null
  throw new ProviderFailure('unavailable', { message: `m2.melon.com answered ${said || 'nothing it could be read by'}` })
}

/** A search row's fields, by name: "" for one it does not have. Read as
 * text, for a name's own spaces are hard ones there ("Cardi&nbsp;B"). */
type Row = (field: string) => string

function rowsIn(html: string): Row[] {
  return [...html.matchAll(/<li class="list_item([\s\S]*?)<\/li>/g)].map(([, row = '']) => {
    const fields = new Map([['date', /<span class="date">([^<]*)/.exec(row)?.[1] ?? '']])
    for (const [, attribute, input = '', value = ''] of row.matchAll(/\s(?:(d-\w+)|name="(\w+)"\s+value)="([^"]*)"/g)) {
      fields.set(attribute ?? input, htmlToText(value))
    }
    return (field) => fields.get(field) ?? ''
  })
}

/** The comma a row writes inside a name (U+201A), where a plain one parts two. */
const COMMA_IN_NAME = String.fromCharCode(0x201a)

/** Who a row credits. It lists the names (", ") apart from their ids (","). */
function peopleIn(row: Row): Person[] {
  const ids = row('artistId').split(',')
  const names = row('artistName').split(', ')
  const paired = names.length === ids.length ? names : [row('artistName')]
  return paired.filter(Boolean).map((name, i) => ({ ARTISTID: ids[i]!, ARTISTNAME: name.replaceAll(COMMA_IN_NAME, ',') }))
}

function songIn(row: Row): Song {
  return {
    SONGID: row('d-songId'),
    SONGNAME: row('d-songName'),
    ALBUMID: row('d-albumId'),
    ALBUMNAME: row('d-albumName'),
    ARTISTLIST: peopleIn(row),
    ALBUMIMGLARGE: row('d-albumImage'),
    ISADULT: row('adultFlg') === 'true',
  }
}

function releaseIn(row: Row): Release {
  return {
    ALBUMID: row('d-albumId'),
    ALBUMNAME: row('d-albumName'),
    ARTISTLIST: peopleIn(row),
    ALBUMIMGLARGE: row('d-albumImage'),
    ISSUEDATE: row('date'),
  }
}

// ── as Songstress lists it ──────────────────────────────────────────────────

/** A picture's own address, without the size a page asks for it at. */
function picture(src = ''): string | undefined {
  const url = src.trim().replace(/^\/\//, 'https://').replace(/^http:/, 'https:').replace(/(?:\?|\/melon\/).*$/, '')
  return url.startsWith('https://cdnimg.melon.co.kr/') ? url : undefined
}

/** "2022.12.19" as 2022-12-19, or as much of it as Melon knows: it writes
 * "00" for a day or a month it does not, and "-" or nothing for no date. */
function dateOf(value = ''): string | undefined {
  const [, year, month, day] = /^(\d{4})(?:\.(0[1-9]|1[0-2])(?:\.(0[1-9]|[12]\d|3[01]))?)?/.exec(value) ?? []
  return [year, month, day].filter(Boolean).join('-') || undefined
}

/** Everyone credited, and the id of the first, where that is someone with a page. */
function credits(people: Person[] = []): { artists: string[]; artistId?: string } {
  const named = people.filter((one) => one.ARTISTNAME)
  const id = named[0]?.ARTISTID
  return { artists: named.map((one) => one.ARTISTNAME), artistId: id === VARIOUS_ARTISTS ? undefined : id || undefined }
}

/** A number Melon writes as text, or nothing for none. */
const count = (value?: string): number | undefined => Number(value) || undefined

function trackOf(song: Song): CatalogTrack {
  return {
    id: song.SONGID,
    title: song.SONGNAME,
    ...credits(song.ARTISTLIST),
    album: song.ALBUMNAME || undefined,
    albumId: song.ALBUMID || undefined,
    durationS: count(song.PLAYTIME),
    trackNumber: count(song.TRACKNO),
    releaseDate: dateOf(song.ISSUEDATE),
    explicit: song.ISADULT,
    coverUrl: picture(song.ALBUMIMGLARGE),
    url: `${SITE}/song/detail.htm?songId=${song.SONGID}`,
  }
}

/** A song with what its album adds: whose it is, where that is not the
 * song's artist, the date a list of songs leaves out, and a larger cover. */
function trackOn(song: Song, release: Partial<Release> = {}): CatalogTrack {
  const track = trackOf(song)
  const [albumArtist] = credits(release.ARTISTLIST).artists
  return {
    ...track,
    albumArtist: albumArtist === track.artists[0] ? undefined : albumArtist,
    releaseDate: track.releaseDate ?? dateOf(release.ISSUEDATE),
    coverUrl: picture(release.ALBUMIMGLARGE) ?? track.coverUrl,
  }
}

/** Melon's word for a release, where it is one of Songstress's kinds: its
 * others (a soundtrack, a live album, remixes) say what is on it. */
const KINDS = new Map<string, CatalogAlbum['kind']>([
  ['정규', 'album'],
  ['싱글', 'single'],
  ['EP', 'ep'],
  ['베스트', 'compilation'],
  ['옴니버스', 'compilation'],
])

/** What a release is. An artist's list has no word for it, only how many
 * songs: up to three make a single, up to six an EP. */
function kindOf(release: Release, word = ''): CatalogAlbum['kind'] {
  const named = KINDS.get(word)
  if (named) return named
  if (release.ARTISTLIST?.[0]?.ARTISTID === VARIOUS_ARTISTS) return 'compilation'
  const songs = count(release.SONGCNT)
  if (!songs) return undefined
  if (songs > 6) return 'album'
  return songs > 3 ? 'ep' : 'single'
}

function albumOf(release: Release, word?: string): CatalogAlbum {
  return {
    id: release.ALBUMID,
    title: release.ALBUMNAME,
    ...credits(release.ARTISTLIST),
    kind: kindOf(release, word),
    releaseDate: dateOf(release.ISSUEDATE),
    trackCount: count(release.SONGCNT),
    coverUrl: picture(release.ALBUMIMGLARGE),
    url: `${SITE}/album/music.htm?albumId=${release.ALBUMID}`,
  }
}

function artistOf(id: string, name: string, image?: string): CatalogArtist {
  return { id, name, imageUrl: picture(image), url: `${SITE}/artist/detail.htm?artistId=${id}` }
}

// ── search ──────────────────────────────────────────────────────────────────

/** Melon's page for each kind of search, and the field that says which one a row is. */
const LISTS = {
  track: { page: 'searchsong_list', id: 'd-songId' },
  album: { page: 'searchalbum_list', id: 'd-albumId' },
  artist: { page: 'searchartist_list', id: 'd-artistId' },
} as const

/** The rows a search finds. Melon reads the words escaped twice, as its own
 * page sends them: once is enough for Latin letters, and finds nothing in
 * Korean. It says so where it finds nothing, so a page with neither rows nor
 * those words is one this cannot read, never an empty answer. */
async function found(type: keyof typeof LISTS, { text, limit, offset }: SearchQuery): Promise<Row[]> {
  const query = queryString({ keyword: encodeURIComponent(text), startIndex: offset + 1, pageSize: limit })
  const { page, id } = LISTS[type]
  const html = await fetchText(`${SEARCH}/${page}.htm?${query}`, { headers: HEADERS })
  const rows = rowsIn(html).filter((row) => row(id))
  if (rows.length === 0 && !html.includes('class="error"')) {
    throw new ProviderFailure('unavailable', { message: 'm.app.melon.com answered a page that is no search' })
  }
  return rows.slice(0, limit)
}

export async function search(query: SearchQuery): Promise<SearchResults> {
  const rowsOf = (type: keyof typeof LISTS) => (query.types.includes(type) ? found(type, query) : undefined)
  const [tracks, albums, artists] = await Promise.all([rowsOf('track'), rowsOf('album'), rowsOf('artist')])
  return {
    tracks: tracks?.map((row) => trackOf(songIn(row))),
    albums: albums?.map((row) => albumOf(releaseIn(row))),
    artists: artists?.map((row) => artistOf(row('d-artistId'), row('d-artistName'), row('d-artistImage'))),
  }
}

// ── by id ───────────────────────────────────────────────────────────────────

/** Every id of Melon's is a number. */
const isId = (id: string): boolean => /^\d+$/.test(id)

/** What Melon's page of a song is made from. */
interface SongPage {
  SONGINFO?: Song
  ALBUMINFO?: Release
  ARTISTLIST?: Person[]
  /** Its words, a line each; "" when it has none, or is for adults alone. */
  LYRIC?: string
}

const songPage = (id: string): Promise<SongPage | null> => ask('v5/song/info.json', { songId: id })

/** A song and its words, "" for none. */
export async function songWithWords(id: string): Promise<{ track: CatalogTrack; words: string } | null> {
  const page = isId(id) ? await songPage(id) : null
  return page?.SONGINFO ? { track: trackOn(page.SONGINFO, page.ALBUMINFO), words: page.LYRIC?.trim() ?? '' } : null
}

export async function track(id: string): Promise<CatalogTrack | null> {
  return (await songWithWords(id))?.track ?? null
}

export async function album(id: string): Promise<CatalogAlbumDetail | null> {
  if (!isId(id)) return null
  const [page, songs] = await Promise.all([
    ask<{ ALBUMINFO?: Release; ALBUMTYPE?: string }>('v3/album/info.json', { albumId: id }),
    ask<{ CDLIST?: { CDNO: string; SONGLIST?: Song[] }[] }>('v2/album/song/list.json', { albumId: id }),
  ])
  const release = page?.ALBUMINFO
  if (!release) return null
  const tracks = (songs?.CDLIST ?? []).flatMap((disc) =>
    (disc.SONGLIST ?? []).map((song) => ({ ...trackOn(song, release), discNumber: count(disc.CDNO) })),
  )
  return { ...albumOf(release, page.ALBUMTYPE), tracks }
}

/** Whether a release or a song is credited to the artist. */
const isBy = (id: string, { ARTISTLIST = [] }: Pick<Release, 'ARTISTLIST'>): boolean => ARTISTLIST.some((one) => one.ARTISTID === id)

/** An artist, with their hundred newest releases and fifty most played
 * songs. Melon lists the releases they only sing on beside their own: those
 * are left out, unless there are no others. The lists are asked for once
 * there is such an artist: for one there is not, they fail. */
export async function artist(id: string): Promise<CatalogArtistDetail | null> {
  if (!isId(id) || id === VARIOUS_ARTISTS) return null
  const page = await ask<{ ARTISTNAME?: string; INTRO?: string }>('v1/artist/detail/info.json', { artistId: id })
  if (!page?.ARTISTNAME) return null
  const [albums, songs] = await Promise.all([
    ask<{ ALBUMLIST?: Release[] }>('v1/artist/music/albumList.json', { artistId: id, startIndex: 1, pageSize: 100 }),
    ask<{ SONGLIST?: Song[] }>('v2/artist/music/songList.json', { artistId: id, orderBy: 'POP', startIndex: 1, pageSize: 50 }),
  ])
  const listed = albums?.ALBUMLIST ?? []
  const own = listed.filter((release) => isBy(id, release))
  const top = songs?.SONGLIST ?? []
  return {
    ...artistOf(id, page.ARTISTNAME, await portrait(id, top.find((song) => isBy(id, song)))),
    biography: page.INTRO?.trim() || undefined,
    albums: (own.length > 0 ? own : listed).map((release) => albumOf(release)),
    topTracks: top.map((song) => trackOf(song)),
  }
}

/** An artist's picture, which Melon's answers about them leave out and the
 * page of a song of theirs has. */
async function portrait(id: string, song?: Song): Promise<string | undefined> {
  const page = song && (await songPage(song.SONGID))
  return page?.ARTISTLIST?.find((one) => one.ARTISTID === id)?.ARTISTIMG
}

// ── links ───────────────────────────────────────────────────────────────────

/** What a link opens. Each of Melon's sites names a song, an album or an
 * artist the same way, on every page it has about one. */
export async function resolve(url: string): Promise<LinkResult | null> {
  const address = parseUrl(url)
  switch (address?.path.split('/')[1]) {
    case 'song': {
      const song = await track(urlParam(address, 'songId'))
      return song && { type: 'track', track: song }
    }
    case 'album': {
      const release = await album(urlParam(address, 'albumId'))
      return release && { type: 'album', album: release }
    }
    case 'artist': {
      const person = await artist(urlParam(address, 'artistId'))
      return person && { type: 'artist', artist: person }
    }
  }
  return null
}
