// JioSaavn's catalogue: its songs, albums, playlists and artists, by search,
// by id or by link, the songs it relates to one, and what its home page
// holds today.
//
// A port of the Mornye "jiosaavn" extension 1.0.10 (HemanthJabalpuri's
// spotiflac-jiosaavn-extension, MIT, with the Mornye registry's
// compatibility fixes, LGPL-3.0-only; see NOTICE). JioSaavn's web API
// answers JSON at api.php; each song carries its media address sealed with
// DES (des.ts), which names the 96 kbps file; the other qualities are the
// same address with their bitrate.

import {
  base64Bytes,
  fetchText,
  nullIfMissing,
  parseUrl,
  queryString,
  songstress,
  unescapeHtml,
  type CatalogAlbum,
  type CatalogAlbumDetail,
  type CatalogArtist,
  type CatalogArtistDetail,
  type CatalogPlaylist,
  type CatalogPlaylistDetail,
  type CatalogTrack,
  type LinkResult,
  type RecommendedTrack,
  type RecommendSeed,
  type SearchQuery,
  type SearchResults,
  type TrackQuery,
} from 'songstress/server'
import { openSealed } from './des'
import { onAlbum, plainTitle, sameRecording, sameSong } from './match'

/** The id of its source, as the manifest's `providers` have it. */
export const SOURCE = 'jiosaavn'

const SITE = 'https://www.jiosaavn.com'
export const REFERER = `${SITE}/`
const GEO = 'geo=19.0760%2C72.8777%2CIN%2CMaharashtra%2CMumbai%2C400001'
const PAGE = 100
/** What a desktop browser sends: JioSaavn answers it as it answers one. */
const BROWSER = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'

/** The languages the admin chose, as JioSaavn's cookie names them. */
export async function languages(): Promise<string> {
  const chosen = (await songstress.settings.get<string>('lang').catch(() => null)) ?? ''
  const clean = chosen
    .split(',')
    .map((l) => l.trim().toLowerCase())
    .filter((l) => /^[a-z]+$/.test(l))
  return clean.length ? clean.join(',') : 'english'
}

type Raw = Record<string, unknown>

/** One of api.php's calls; null when it has no such thing, which it says
 * with an empty answer. */
async function call<T = Raw>(name: string, params: Record<string, string | number | undefined>): Promise<T | null> {
  const lang = await languages()
  const url = `${SITE}/api.php?${queryString({ __call: name, _format: 'json', _marker: 0, api_version: 4, ctx: 'web6dot0', ...params })}`
  const headers = {
    'user-agent': BROWSER,
    accept: 'application/json, text/plain, */*',
    'accept-language': 'en-US,en;q=0.9',
    'x-requested-with': 'XMLHttpRequest',
    referer: REFERER,
    cookie: `DL=english; ${GEO}; L=${encodeURIComponent(lang)}`,
  }
  const answer = await nullIfMissing(() => fetchText(url, { headers }))
  return answer?.trim() ? (JSON.parse(answer) as T) : null
}

// ── JioSaavn's shapes, and Songstress's ─────────────────────────────────────

const str = (value: unknown): string => (value === null || value === undefined ? '' : String(value))
/** A name or a text as a reader sees it. Its editors' playlists come escaped
 * twice ("R&amp;amp;B Breakup"), so what is left of the first reading is read
 * again. */
const textOf = (value: unknown): string => unescapeHtml(unescapeHtml(str(value))).replace(/\s+/g, ' ').trim()

/** The last part of a JioSaavn address: its token. */
function tokenOf(url: unknown): string {
  const parts = str(url).split(/[?#]/)[0]!.replace(/\/+$/, '').split('/')
  return parts[parts.length - 1] ?? ''
}

/** An id or token JioSaavn takes, from an address too; "" otherwise. */
function reference(value: string): string {
  const v = /^https?:\/\//i.test(value.trim()) ? tokenOf(value) : value.trim()
  return /^[A-Za-z0-9_,.-]{1,128}$/.test(v) ? v : ''
}

/** What stands on JioSaavn's site where it has no picture: a grey microphone
 * for an artist without a photo. No picture then, so that Songstress draws its
 * own (the artist's first letter). */
const STAND_IN = /^https:\/\/www\.jiosaavn\.com\/_i\//i

function image(url: unknown): string | undefined {
  const u = str(url).replace(/^http:/, 'https:').replace(/(?:50|150)x(?:50|150)(\.[a-z]+)(?=[?#]|$)/i, '500x500$1')
  return u && !STAND_IN.test(u) ? u : undefined
}

/** The song's media address, opened: the 96 kbps file on JioSaavn's CDN. */
function mediaOf(more: Raw): string {
  const sealed = str(more.encrypted_media_url)
  if (!sealed) return ''
  const url = openSealed(Array.from(base64Bytes(sealed))).trim().replace(/^http:/, 'https:')
  return /^https:\/\/aac\.saavncdn\.com\//i.test(url) ? url : ''
}

const rows = (value: unknown): Raw[] => (Array.isArray(value) ? (value as Raw[]) : [])
const moreOf = (item: Raw): Raw => (item.more_info ?? {}) as Raw

/** The first of these fields that says something: JioSaavn puts one now in
 * `more_info`, now beside it. */
function field(item: Raw, ...names: string[]): unknown {
  const more = moreOf(item)
  return names.map((name) => more[name] || item[name]).find(Boolean)
}

const namesOf = (artists: Raw[]): string[] => [...new Set(artists.map((a) => textOf(a.name)).filter(Boolean))]

/** Who an item says it is by, in words: "Mithoon, Arijit Singh - Aashiqui 2". */
function creditOf(item: Raw): string[] {
  const credit = textOf(field(item, 'primary_artists', 'singers') ?? str(item.subtitle).split(' - ')[0])
  return credit.split(',').map((name) => name.trim()).filter(Boolean)
}

function artistsOf(item: Raw): { artists: string[]; artistId?: string } {
  const map = (moreOf(item).artistMap ?? {}) as Raw
  const primary = rows(map.primary_artists)
  const said = [
    namesOf([...primary, ...rows(map.featured_artists)]),
    creditOf(item),
    // A film's score names nobody but who wrote it.
    namesOf(rows(map.artists).filter((a) => a.role === 'music')),
  ]
  return { artists: said.find((names) => names.length > 0) ?? [], artistId: str(primary[0]?.id) || undefined }
}

const positive = (value: unknown): number | undefined => {
  const n = Number(value)
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : undefined
}

function isrcOf(value: unknown): string | undefined {
  const isrc = str(value).toUpperCase().replace(/[\s-]/g, '')
  return /^[A-Z]{2}[A-Z0-9]{3}\d{7}$/.test(isrc) ? isrc : undefined
}

export interface Song {
  track: CatalogTrack
  media: string
  genre?: string
  label?: string
}

const explicitOf = (raw: Raw): boolean => raw.explicit_content === '1' || raw.explicit_content === 1 || raw.explicit_content === true

/** What an item always says of itself, a playlist too. */
interface Named {
  id: string
  title: string
  coverUrl?: string
  url?: string
}

function named(raw: Raw): Named | null {
  const id = str(raw.id || raw.albumid) || tokenOf(raw.perma_url)
  const title = textOf(raw.title || raw.song)
  return id && title ? { id, title, coverUrl: image(raw.image), url: str(raw.perma_url) || undefined } : null
}

const releaseOf = (raw: Raw): string | undefined => str(field(raw, 'release_date', 'year')) || undefined

function songOf(raw: Raw, n?: number): Song | null {
  const its = named(raw)
  if (!its) return null
  const track: CatalogTrack = {
    ...its,
    ...artistsOf(raw),
    album: textOf(field(raw, 'album')) || undefined,
    albumId: str(field(raw, 'album_id', 'albumid')) || tokenOf(field(raw, 'album_url')) || undefined,
    durationS: positive(field(raw, 'duration')),
    trackNumber: positive(field(raw, 'track_number')) ?? n,
    discNumber: positive(field(raw, 'disc_number')),
    releaseDate: releaseOf(raw),
    isrc: isrcOf(field(raw, 'isrc')),
    explicit: explicitOf(raw),
  }
  return { track, media: mediaOf(moreOf(raw)), genre: textOf(field(raw, 'genre')) || undefined, label: textOf(field(raw, 'label')) || undefined }
}

const tracksOf = (rows: unknown, numbered: boolean): CatalogTrack[] =>
  ((rows as Raw[] | undefined) ?? [])
    .map((row, i) => songOf(row, numbered ? i + 1 : undefined)?.track ?? null)
    .filter((t): t is CatalogTrack => t !== null)

const songCount = (raw: Raw): number | undefined => positive(field(raw, 'song_count', 'list_count'))

function albumOf(raw: Raw): CatalogAlbum | null {
  const its = named(raw)
  if (!its) return null
  const trackCount = songCount(raw)
  return { ...its, ...artistsOf(raw), kind: trackCount === 1 ? 'single' : 'album', explicit: explicitOf(raw), releaseDate: releaseOf(raw), trackCount }
}

function playlistOf(raw: Raw): CatalogPlaylist | null {
  const its = named(raw)
  return its && { ...its, owner: textOf(moreOf(raw).firstname || raw.subtitle) || undefined, trackCount: songCount(raw) ?? positive(raw.count) }
}

function artistOf(raw: Raw): CatalogArtist | null {
  const urls = (raw.urls ?? {}) as Raw
  const id = str(raw.artistId || raw.id) || tokenOf(urls.overview || raw.perma_url)
  const name = textOf(raw.title || raw.name)
  if (!id || !name) return null
  return { id, name, imageUrl: image(raw.image), url: str(raw.perma_url) || undefined }
}

const present = <T>(items: (T | null)[]): T[] => items.filter((i): i is T => i !== null)

// ── reading ─────────────────────────────────────────────────────────────────

export async function fetchSong(id: string): Promise<Song | null> {
  const ref = reference(id)
  if (!ref) return null
  // An 8-character id is a catalogue id; anything else a link's token.
  const byIdFirst = /^[A-Za-z0-9_-]{8}$/.test(ref)
  for (const byId of [byIdFirst, !byIdFirst]) {
    const answer = byId
      ? await call<{ songs?: Raw[] }>('song.getDetails', { pids: ref })
      : await call<{ songs?: Raw[] }>('webapi.get', { token: ref, type: 'song', includeMetaTags: 0 })
    const raw = (answer?.songs ?? []).find((s) => str(s.id) === ref || tokenOf(s.perma_url) === ref)
    if (raw) return songOf(raw)
  }
  return null
}

export async function fetchAlbum(id: string): Promise<CatalogAlbumDetail | null> {
  const ref = reference(id).replace(/^albumid_/, '')
  if (!ref) return null
  const raw = /^\d+$/.test(ref)
    ? await call('content.getAlbumDetails', { albumid: ref })
    : await call('webapi.get', { token: ref, type: 'album', includeMetaTags: 0 })
  const album = raw ? albumOf(raw) : null
  return album ? { ...album, tracks: tracksOf(raw!.list ?? raw!.songs, true) } : null
}

/** A playlist, every page of it (JioSaavn hands out 100 a page). */
export async function fetchPlaylist(id: string): Promise<CatalogPlaylistDetail | null> {
  const ref = reference(id).replace(/^playlist_/, '')
  if (!ref) return null
  const byId = /^\d+$/.test(ref)
  const page = (p: number) =>
    byId ? call('playlist.getDetails', { listid: ref, p, n: PAGE }) : call('webapi.get', { token: ref, type: 'playlist', includeMetaTags: 0, p, n: PAGE })
  const first = await page(1)
  const playlist = first ? playlistOf(first) : null
  if (!first || !playlist) return null
  const rows = [...((first.list as Raw[] | undefined) ?? [])]
  const seen = new Set(rows.map((r) => str(r.id)))
  const total = positive(first.list_count) ?? 0
  for (let p = 2, last = rows.length; last >= PAGE && (!total || seen.size < total) && p <= 100; p++) {
    const next = (await page(p))?.list as Raw[] | undefined
    last = next?.length ?? 0
    const added = (next ?? []).filter((r) => !seen.has(str(r.id)))
    if (added.length === 0) break
    for (const r of added) seen.add(str(r.id))
    rows.push(...added)
  }
  return { ...playlist, tracks: tracksOf(rows, false) }
}

/** An artist's life, which JioSaavn sends as JSON in a string: its first part. */
function biographyOf(value: unknown): string | undefined {
  const opening = /"text":\s*("(?:[^"\\]|\\.)*")/.exec(str(value))?.[1]
  return opening ? textOf(JSON.parse(opening)) || undefined : undefined
}

export async function fetchArtist(id: string): Promise<CatalogArtistDetail | null> {
  const ref = reference(id).replace(/^artistid_/, '')
  if (!ref) return null
  const params = { page: 0, n_song: 50, n_album: 50, sub_type: '', category: 'popular', sort_order: 'asc' }
  const raw = /^\d+$/.test(ref)
    ? await call('artist.getArtistPageDetails', { artistId: ref, ...params })
    : await call('webapi.get', { token: ref, type: 'artist', p: 0, ...params })
  const artist = raw ? artistOf(raw) : null
  if (!raw || !artist) return null
  const singles = present(((raw.singles as Raw[] | undefined) ?? []).map(albumOf)).map((a) => ({ ...a, kind: 'single' as const }))
  return {
    ...artist,
    biography: biographyOf(raw.bio),
    albums: [...present(((raw.topAlbums as Raw[] | undefined) ?? []).map(albumOf)), ...singles],
    topTracks: tracksOf(raw.topSongs, false),
  }
}

// ── search ──────────────────────────────────────────────────────────────────

const SEARCHES = {
  track: ['search.getResults', 'song'],
  album: ['search.getAlbumResults', 'album'],
  playlist: ['search.getPlaylistResults', 'playlist'],
  artist: ['search.getArtistResults', 'artist'],
} as const

export async function search({ text, types, limit, offset }: SearchQuery): Promise<SearchResults> {
  const out: SearchResults = {}
  const page = Math.floor(offset / Math.max(limit, 1)) + 1
  for (const type of types) {
    const known = SEARCHES[type as keyof typeof SEARCHES]
    if (!known) continue
    const answer = await call<{ results?: Raw[] }>(known[0], { q: text, p: page, n: limit })
    // Its first page holds ten, however few are asked for.
    const rows = (answer?.results ?? []).filter((r) => r.type === known[1]).slice(0, limit)
    if (type === 'track') out.tracks = present(rows.map((r) => songOf(r)?.track ?? null))
    if (type === 'album') out.albums = present(rows.map(albumOf))
    if (type === 'playlist') out.playlists = present(rows.map(playlistOf))
    if (type === 'artist') out.artists = present(rows.map(artistOf))
  }
  return out
}

// ── links ───────────────────────────────────────────────────────────────────

export async function resolve(url: string): Promise<LinkResult | null> {
  const address = parseUrl(url)
  if (!address) return null
  const token = tokenOf(url)
  const path = address.path
  if (path.includes('/song/')) {
    const song = await fetchSong(token)
    return song ? { type: 'track', track: song.track } : null
  }
  if (path.includes('/album/')) {
    const album = await fetchAlbum(token)
    return album ? { type: 'album', album } : null
  }
  if (path.includes('/playlist/') || path.includes('/featured/')) {
    const playlist = await fetchPlaylist(token)
    return playlist ? { type: 'playlist', playlist } : null
  }
  if (path.includes('/artist/')) {
    const artist = await fetchArtist(token)
    return artist ? { type: 'artist', artist } : null
  }
  return null
}

// ── one song among JioSaavn's ───────────────────────────────────────────────

async function songsFor(name: string, artist: string): Promise<Song[]> {
  const answer = await call<{ results?: Raw[] }>('search.getResults', { q: `${name} ${artist}`, p: 1, n: 20 })
  return present((answer?.results ?? []).filter((r) => r.type === 'song').map((r) => songOf(r)))
}

/** The song that is right, searched for by its title, and then by its title
 * without its asides, which JioSaavn's search takes as words of the name. */
async function firstOf({ title, artist, album }: TrackQuery, right: (candidate: Song) => boolean): Promise<Song | null> {
  if (!title || !artist) return null
  for (const name of new Set([title, plainTitle(title)])) {
    const found = onAlbum((await songsFor(name, artist)).filter(right), album)
    if (found) return found
  }
  return null
}

/** The JioSaavn song that is this very recording, with a media address. */
export function find(song: TrackQuery): Promise<Song | null> {
  const isrc = isrcOf(song.isrc)
  return firstOf(song, ({ media, track }) => media !== '' && sameRecording(song, isrc, track))
}

function recommendedOf({ track }: Song): RecommendedTrack[] {
  const { title, artists, album, isrc, durationS, coverUrl } = track
  return artists[0] ? [{ title: plainTitle(title), artist: artists[0], album, isrc, durationS, coverUrl }] : []
}

/** The songs JioSaavn relates to one, where it has that one. Only what its
 * phone app is told answers here: its web page's own context gets none. */
export async function similar({ title = '', artist = '', album }: RecommendSeed, limit: number): Promise<RecommendedTrack[]> {
  const song = { title, artist, album }
  const id = (await firstOf(song, ({ track }) => sameSong(song, track)))?.track.id
  if (!id) return []
  const answer = await call<Raw[] | Record<string, Raw[]>>('reco.getreco', { pid: id, ctx: 'android' })
  const rows = Array.isArray(answer) ? answer : (answer?.[id] ?? [])
  return present(rows.map((row) => songOf(row))).flatMap(recommendedOf).slice(0, limit)
}

// ── what is on its home page ────────────────────────────────────────────────

export type HomeItem =
  | { kind: 'track'; item: CatalogTrack }
  | { kind: 'album'; item: CatalogAlbum }
  | { kind: 'playlist'; item: CatalogPlaylist }

function homeItem(raw: Raw): HomeItem | null {
  const track = raw.type === 'song' ? songOf(raw)?.track : undefined
  if (track) return { kind: 'track', item: track }
  const album = raw.type === 'album' ? albumOf(raw) : null
  if (album) return { kind: 'album', item: album }
  const playlist = raw.type === 'playlist' ? playlistOf(raw) : null
  return playlist && { kind: 'playlist', item: playlist }
}

/** What JioSaavn's home page holds, by its own name for each part
 * ("charts", "new_albums"), in the languages chosen. */
export async function home(): Promise<(part: string) => HomeItem[]> {
  const answer = await call('webapi.getLaunchData', {})
  if (!answer) throw new Error('JioSaavn sent no home page')
  return (part) => present(((answer[part] as Raw[] | undefined) ?? []).map(homeItem))
}
