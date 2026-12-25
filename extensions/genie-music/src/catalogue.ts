// Genie Music's catalogue: its songs, albums and artists, by search, by id
// or by link, and its charts and playlists as playlists.
//
// Written for Songstress from Genie's own pages (www.genie.co.kr), not from
// the Mornye "genie-music" extension, whose code carries no licence. Genie
// has no public API: its search and detail pages are read as HTML, by the
// markup they use (a song row is <tr class="list" songid=…>, an id is the
// argument of the page's own fnViewArtist and fnViewAlbumLayer calls).

import {
  fetchText,
  htmlToText,
  nullIfMissing,
  parseUrl,
  queryString,
  urlParam,
  type CatalogAlbum,
  type CatalogAlbumDetail,
  type CatalogArtist,
  type CatalogArtistDetail,
  type CatalogPlaylist,
  type CatalogPlaylistDetail,
  type CatalogTrack,
  type LinkResult,
  type SearchQuery,
  type SearchResults,
} from 'songstress/server'

/** The id of its source, as the manifest's `providers` have it. */
export const SOURCE = 'genie-music'

const SITE = 'https://www.genie.co.kr'

/** What a desktop browser sends: Genie answers it as it answers one. */
const HEADERS = {
  'user-agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  'accept-language': 'ko-KR,ko;q=0.9,en;q=0.8',
}

/** A page of Genie's, or null when it has no such thing. */
function pageOf(path: string, params: Record<string, string | number> = {}): Promise<string | null> {
  const query = queryString(params)
  return nullIfMissing(() => fetchText(`${SITE}${path}${query && `?${query}`}`, { headers: HEADERS }))
}

/** An image's address at 600 px, https. Some pages write it without its
 * host, which is always the one. */
function cover(src: string | undefined): string | undefined {
  if (!src) return undefined
  const url = src.trim().replace(/^\/(?!\/)/, 'https://image.genie.co.kr/').replace(/^\/\//, 'https://').replace(/^http:/, 'https:').replace(/\/dims\/.*$/, '')
  return /^https:\/\/image\.genie\.co\.kr\//.test(url) ? url.replace(/_\d+x\d+(\.\w+)$/i, '_600x600$1') : undefined
}

const first = (html: string, pattern: RegExp): string => pattern.exec(html)?.[1] ?? ''

/** The ids Genie's pages pass to their own functions. */
const CALLS = {
  fnViewArtist: /fnViewArtist\(\s*'?(\d+)'?/,
  fnViewAlbumLayer: /fnViewAlbumLayer\(\s*'?(\d+)'?/,
} as const
const idIn = (html: string, call: keyof typeof CALLS): string => first(html, CALLS[call])

/** "02:36" or "1:02:36" in seconds. */
function lengthOf(value: string): number | undefined {
  const parts = value.trim().split(':').map(Number)
  if (parts.length < 2 || parts.some((p) => !Number.isFinite(p))) return undefined
  return parts.reduce((total, part) => total * 60 + part, 0) || undefined
}

/** "2026.09.10" as 2026-09-10. */
function dateOf(value: string): string | undefined {
  const match = /(\d{4})[.-](\d{2})(?:[.-](\d{2}))?/.exec(value)
  return match ? [match[1], match[2], match[3]].filter(Boolean).join('-') : undefined
}

/** The value beside a label in a detail page's info list ("재생시간"). */
function info(html: string, label: string): string {
  const list = first(html, /<ul class="info-data">([\s\S]*?)<\/ul>/)
  for (const item of list.split(/<li\b/)) {
    if (item.includes(`alt="${label}"`)) return first(item, /<span class="value">([\s\S]*?)<\/span>\s*(?:<\/li>|$)/) || first(item, /<span class="value">([\s\S]*)/)
  }
  return ''
}

// ── rows ────────────────────────────────────────────────────────────────────

interface OfAlbum {
  id: string
  title: string
  cover?: string
  releaseDate?: string
}

/** The words of a row's link of one kind, less the marks before them ("TITLE"). */
function linkText(row: string, kind: 'title' | 'artist' | 'albumtitle'): string {
  const link = first(row, new RegExp(`<a[^>]*class="${kind} ellipsis"[^>]*>([\\s\\S]*?)</a>`))
  return htmlToText(link.replace(/<span class="icon[^"]*">[\s\S]*?<\/span>/g, ''))
}

/** What a song row says of its album, where the page is not the album's own. */
function albumInRow(row: string): Pick<CatalogTrack, 'album' | 'albumId' | 'coverUrl'> {
  return {
    album: linkText(row, 'albumtitle') || undefined,
    albumId: idIn(row, 'fnViewAlbumLayer') || undefined,
    coverUrl: cover(first(row, /<img[^>]*src="([^"]+)"/)),
  }
}

/** What an album's own page says of each of its song rows. */
function rowOfAlbum(row: string, album: OfAlbum): Partial<CatalogTrack> {
  const number = Number(htmlToText(first(row, /<td class="number"[^>]*>([\s\S]*?)<(?:\/td|td|span)/)))
  return { album: album.title, albumId: album.id, trackNumber: number || undefined, releaseDate: album.releaseDate, coverUrl: album.cover }
}

/** The song rows of a page: each <tr class="list" songid=…>. */
function songRows(html: string, album?: OfAlbum): CatalogTrack[] {
  const rows = [...html.matchAll(/<tr class="list"[^>]*songid="\s*(\d+)\s*"[^>]*>([\s\S]*?)<\/tr>/gi)]
  return rows.flatMap(([, id = '', row = '']) => {
    const title = linkText(row, 'title')
    const artist = linkText(row, 'artist')
    if (!title) return []
    return [{
      id,
      title,
      artists: artist ? [artist] : [],
      artistId: idIn(row, 'fnViewArtist') || undefined,
      ...(album ? rowOfAlbum(row, album) : albumInRow(row)),
      url: `${SITE}/detail/songInfo?xgnm=${id}`,
    }]
  })
}

/** An album's kind, as its line says it ("싱글/EP", "정규앨범", "컴필레이션").
 * Genie has one word for a single and an EP: four songs make the latter. */
function kindOf(line: string, trackCount: number | undefined): CatalogAlbum['kind'] {
  if (/컴필레이션/.test(line)) return 'compilation'
  if (!/싱글|EP/i.test(line)) return 'album'
  return (trackCount ?? 0) > 3 ? 'ep' : 'single'
}

function albumItems(html: string): CatalogAlbum[] {
  const out: CatalogAlbum[] = []
  for (const item of html.matchAll(/<li class="list-album"[^>]*>([\s\S]*?)<\/dl>/g)) {
    const body = item[1]!
    const id = idIn(body, 'fnViewAlbumLayer')
    const title = htmlToText(first(body, /<dt class="ellipsis">([\s\S]*?)<\/dt>/))
    if (!id || !title) continue
    const artist = htmlToText(first(body, /<a[^>]*class="album-artist"[^>]*>([\s\S]*?)<\/a>/))
    const desc = htmlToText(first(body, /<dd class="desc">([\s\S]*?)<\/dd>/))
    const trackCount = Number(first(desc, /(\d+)곡/)) || undefined
    out.push({
      id,
      title,
      artists: artist ? [artist] : [],
      artistId: idIn(body.slice(body.indexOf('album-artist')), 'fnViewArtist') || undefined,
      kind: kindOf(desc, trackCount),
      releaseDate: dateOf(desc),
      trackCount,
      coverUrl: cover(first(body, /<img[^>]*src="([^"]+)"/)),
      url: `${SITE}/detail/albumInfo?axnm=${id}`,
    })
  }
  return out
}

function artistItems(html: string): CatalogArtist[] {
  const out: CatalogArtist[] = []
  for (const item of html.matchAll(/<div class="artist-item">([\s\S]*?)<\/p>/g)) {
    const body = item[1]!
    const id = idIn(body, 'fnViewArtist')
    const name = htmlToText(first(body, /<span class="artist">([\s\S]*?)<\/span>/))
    if (id && name) out.push({ id, name, imageUrl: cover(first(body, /<img[^>]*src="([^"]+)"/)), url: `${SITE}/detail/artistInfo?xxnm=${id}` })
  }
  return out
}

// ── pages ───────────────────────────────────────────────────────────────────

const pageTitle = (html: string): string => htmlToText(first(html, /<h2 class="name">([\s\S]*?)<\/h2>/))
const ogImage = (html: string): string | undefined => cover(first(html, /og:image"\s+content="([^"]+)"/))

/** The anchor a detail page's info list links with fnGoMore('<kind>', id). */
const LINKS = {
  artistInfo: /<a[^>]*fnGoMore\('artistInfo',\s*'(\d+)'\)[^>]*>([\s\S]*?)<\/a>/,
  albumInfo: /<a[^>]*fnGoMore\('albumInfo',\s*'(\d+)'\)[^>]*>([\s\S]*?)<\/a>/,
} as const

function linked(html: string, kind: keyof typeof LINKS): { id: string; text: string } | null {
  const list = first(html, /<ul class="info-data">([\s\S]*?)<\/ul>/)
  const match = LINKS[kind].exec(list)
  return match ? { id: match[1]!, text: htmlToText(match[2]!) } : null
}

export async function track(id: string): Promise<CatalogTrack | null> {
  if (!/^\d+$/.test(id)) return null
  const html = await pageOf('/detail/songInfo', { xgnm: id })
  const title = html ? pageTitle(html) : ''
  if (!html || !title) return null
  const artist = linked(html, 'artistInfo')
  const album = linked(html, 'albumInfo')
  return {
    id,
    title,
    artists: artist?.text ? [artist.text] : [],
    artistId: artist?.id,
    album: album?.text || undefined,
    albumId: album?.id,
    durationS: lengthOf(htmlToText(info(html, '재생시간'))),
    coverUrl: ogImage(html),
    url: `${SITE}/detail/songInfo?xgnm=${id}`,
  }
}

export async function album(id: string): Promise<CatalogAlbumDetail | null> {
  if (!/^\d+$/.test(id)) return null
  const html = await pageOf('/detail/albumInfo', { axnm: id })
  const title = html ? pageTitle(html) : ''
  if (!html || !title) return null
  const artist = htmlToText(info(html, '아티스트'))
  const releaseDate = dateOf(htmlToText(info(html, '발매일')))
  const coverUrl = ogImage(html)
  return {
    id,
    title,
    artists: artist ? [artist] : [],
    artistId: linked(html, 'artistInfo')?.id,
    releaseDate,
    coverUrl,
    url: `${SITE}/detail/albumInfo?axnm=${id}`,
    tracks: songRows(html, { id, title, cover: coverUrl, releaseDate }),
  }
}

/** The artist's own releases, newest first. Genie lists those they only
 * sing on beside them, which are another artist's: left out, unless there
 * are no others. */
async function releases(id: string): Promise<CatalogAlbum[]> {
  const listed = albumItems((await pageOf('/detail/bArtistAlbumList', { xxnm: id, pg: 1, pgsize: 100, otype: 'newest', atype: 'ALL' })) ?? '')
  const own = listed.filter((release) => release.artistId === id)
  return own.length > 0 ? own : listed
}

export async function artist(id: string): Promise<CatalogArtistDetail | null> {
  if (!/^\d+$/.test(id)) return null
  const html = await pageOf('/detail/artistInfo', { xxnm: id })
  const name = html ? pageTitle(html) : ''
  if (!html || !name) return null
  return { id, name, imageUrl: ogImage(html), url: `${SITE}/detail/artistInfo?xxnm=${id}`, albums: await releases(id), topTracks: songRows(html) }
}

// ── charts, playlists ───────────────────────────────────────────────────────

/** Genie's charts, by the id a playlist of ours has: its address says which
 * with `ditc` (a day, a week, a month) and `rtm` (as it stands this hour). */
export const CHARTS = [
  { id: 'chart-live', title: 'Genie live chart', ditc: 'D', rtm: 'Y' },
  { id: 'chart-daily', title: 'Genie daily chart', ditc: 'D', rtm: 'N' },
  { id: 'chart-weekly', title: 'Genie weekly chart', ditc: 'W', rtm: 'N' },
  { id: 'chart-monthly', title: 'Genie monthly chart', ditc: 'M', rtm: 'N' },
] as const

type Chart = (typeof CHARTS)[number]

/** Where a chart stands at Genie: the link that follows it. */
export const chartUrl = ({ ditc, rtm }: Chart): string => `${SITE}/chart/top200?${queryString({ ditc, rtm })}`

/** A chart's first hundred songs, fifty a page. */
async function chartOf(chart: Chart): Promise<CatalogPlaylistDetail | null> {
  const { id, title, ditc, rtm } = chart
  const pages = await Promise.all([1, 2].map((pg) => pageOf('/chart/top200', { ditc, rtm, pg })))
  const tracks = pages.flatMap((html) => songRows(html ?? ''))
  if (tracks.length === 0) return null
  return { id, title, owner: 'Genie Music', trackCount: tracks.length, coverUrl: tracks[0]!.coverUrl, url: chartUrl(chart), tracks }
}

export async function playlist(id: string): Promise<CatalogPlaylistDetail | null> {
  const chart = CHARTS.find((one) => one.id === id)
  if (chart) return chartOf(chart)
  if (!/^\d+$/.test(id)) return null
  const html = await pageOf('/playlist/detailView', { plmSeq: id })
  const title = html ? htmlToText(first(html, /<h2 class="info__title">([\s\S]*?)<\/h2>/)) : ''
  if (!html || !title) return null
  const tracks = songRows(html)
  return {
    id,
    title,
    owner: htmlToText(first(html, /<dt>제작자<\/dt>\s*<dd>([\s\S]*?)<\/dd>/)) || undefined,
    description: htmlToText(first(html, /<p class="info__title--sub">([\s\S]*?)<\/p>/)) || undefined,
    trackCount: tracks.length,
    coverUrl: ogImage(html),
    url: `${SITE}/playlist/detailView?plmSeq=${id}`,
    tracks,
  }
}

export async function newAlbums(): Promise<CatalogAlbum[]> {
  return albumItems((await pageOf('/newest/album')) ?? '')
}

/** The playlists Genie's editors put on its home page. */
export async function editorsPlaylists(): Promise<CatalogPlaylist[]> {
  const items = ((await pageOf('/')) ?? '').split('<li class="recommend').slice(1)
  return items.flatMap((item) => {
    const id = first(item, /\/playlist\/detailView\?plmSeq=(\d+)/)
    const title = htmlToText(first(item, /<p class="title">([\s\S]*?)<\/p>/))
    if (!id || !title) return []
    const owner = htmlToText(first(item, /<span class="dj-name[^"]*">([\s\S]*?)<\/span>/)) || undefined
    return [{ id, title, owner, coverUrl: cover(first(item, /<img[^>]*src="([^"]+)"/)), url: `${SITE}/playlist/detailView?plmSeq=${id}` }]
  })
}

// ── search, links ───────────────────────────────────────────────────────────

const SEARCHES = { track: '/search/searchSong', album: '/search/searchAlbum', artist: '/search/searchArtist' } as const

export async function search({ text, types, limit, offset }: SearchQuery): Promise<SearchResults> {
  const out: SearchResults = {}
  const pg = Math.floor(offset / 20) + 1
  for (const type of types) {
    const path = SEARCHES[type as keyof typeof SEARCHES]
    if (!path) continue
    const html = (await pageOf(path, { query: text, pg })) ?? ''
    if (type === 'track') out.tracks = songRows(html).slice(0, limit)
    if (type === 'album') out.albums = albumItems(html).slice(0, limit)
    if (type === 'artist') out.artists = artistItems(html).slice(0, limit)
  }
  return out
}

/** The chart an address of its page names: the live one, unless it says. */
function chartAt(ditc: string, rtm: string): Chart | undefined {
  return CHARTS.find((one) => one.ditc === (ditc || 'D') && (ditc !== 'D' || !rtm || one.rtm === rtm))
}

export async function resolve(url: string): Promise<LinkResult | null> {
  const address = parseUrl(url)
  if (!address) return null
  switch (address.path.replace(/\/$/, '')) {
    case '/detail/songInfo': {
      const found = await track(urlParam(address, 'xgnm'))
      return found && { type: 'track', track: found }
    }
    case '/detail/albumInfo': {
      const found = await album(urlParam(address, 'axnm'))
      return found && { type: 'album', album: found }
    }
    case '/detail/artistInfo': {
      const found = await artist(urlParam(address, 'xxnm'))
      return found && { type: 'artist', artist: found }
    }
    case '/playlist/detailView':
    case '/chart/top200': {
      const chart = address.path.startsWith('/chart') ? chartAt(urlParam(address, 'ditc'), urlParam(address, 'rtm')) : undefined
      const found = await playlist(chart?.id ?? urlParam(address, 'plmSeq'))
      return found && { type: 'playlist', playlist: found }
    }
  }
  return null
}
