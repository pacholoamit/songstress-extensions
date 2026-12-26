// Spotify's catalogue as its web player reads it: search, tracks, albums,
// playlists and artists by id or by link (spotify: ones too), and what its
// home page holds.
//
// A port of the Mornye "spotify-web" extension 1.10.9 (Copyright 2026
// zarzet, LGPL-3.0-only; see NOTICE).

import {
  htmlToText,
  parseUrl,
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
import { trackDetails, upcOf } from './metadata'
import { gql, SITE } from './session'

/** The id of its source, as the manifest's `providers` have it. */
export const SOURCE = 'spotify-web'

// ── Spotify's shapes, and Songstress's ──────────────────────────────────────

type Raw = Record<string, unknown>

function at(value: unknown, path: string): unknown {
  let current: unknown = value
  for (const key of path.split('.')) {
    if (current === null || typeof current !== 'object') return undefined
    current = (current as Record<string, unknown>)[key]
  }
  return current
}

const str = (v: unknown): string => (typeof v === 'string' ? v : typeof v === 'number' ? String(v) : '')
const list = (v: unknown): Raw[] => (Array.isArray(v) ? (v as Raw[]) : [])
export const idOfUri = (uri: unknown): string => str(uri).split(':').pop() ?? ''

const areaOf = (source: Raw): number => Number(source.width ?? 0) * Number(source.height ?? 0)

/** An image's sizes: listed as they are, under `sources`, or under the first
 * of several images. */
function sourcesOf(value: unknown): Raw[] {
  const listed = [value, at(value, 'sources'), at(value, 'items.0.sources')].map(list)
  return listed.find((sources) => sources.length > 0) ?? []
}

/** The largest cover, at Spotify's largest size. */
function image(value: unknown): string | undefined {
  const [largest] = sourcesOf(value).filter((source) => source.url).sort((a, b) => areaOf(b) - areaOf(a))
  return largest && str(largest.url).replace(/ab67616d0000(?:1e02|b273)/, 'ab67616d000082c1')
}

/** A date in words, or as a year with the month and the day it may have. */
function date(value: unknown): string | undefined {
  const iso = str(value) || str(at(value, 'isoString'))
  if (iso) return iso.split('T')[0]
  const [year, month, day] = ['year', 'month', 'day'].map((part) => str(at(value, part)))
  if (!year) return undefined
  const known = month && day ? [month, day] : month ? [month] : []
  return [year, ...known.map((part) => part.padStart(2, '0'))].join('-')
}

function artistsIn(items: unknown): { id: string; name: string }[] {
  const out: { id: string; name: string }[] = []
  for (const item of list(Array.isArray(items) ? items : at(items, 'items'))) {
    const a = ((item.data as Raw | undefined) ?? item) as Raw
    const name = str(at(a, 'profile.name') ?? a.name)
    const id = str(a.id) || idOfUri(a.uri)
    if (name && !out.some((o) => o.name.toLowerCase() === name.toLowerCase())) out.push({ id, name })
  }
  return out
}

/** What a track, an album or a playlist always has. */
function named(raw: Raw): { id: string; title: string } | null {
  const [id, title] = [str(raw.id) || idOfUri(raw.uri), str(raw.name)]
  return id && title ? { id, title } : null
}

/** The first of these places that holds a number above none. */
function count(value: unknown, ...paths: string[]): number | undefined {
  return paths.map((path) => Number(at(value, path) ?? 0)).find((n) => n > 0)
}

const KINDS: Record<string, CatalogAlbum['kind']> = { ALBUM: 'album', SINGLE: 'single', EP: 'ep', COMPILATION: 'compilation' }

interface AlbumContext {
  id: string
  title: string
  cover?: string
  date?: string
  artists: string[]
}

/** A track's own artists; a track of an album page lists them apart. */
function trackArtists(t: Raw): { id: string; name: string }[] {
  const own = artistsIn(at(t, 'artists'))
  return own.length ? own : [...artistsIn(at(t, 'firstArtist')), ...artistsIn(at(t, 'otherArtists'))]
}

/** The album a track is on: the page's own, else the track's. */
function albumContextOf(t: Raw, album?: AlbumContext): AlbumContext {
  if (album) return album
  const a = (t.albumOfTrack as Raw | undefined) ?? {}
  return { id: str(a.id) || idOfUri(a.uri), title: str(a.name), cover: image(a.coverArt), date: date(a.date), artists: artistsIn(at(a, 'artists')).map((x) => x.name) }
}

const secondsOf = (ms: number | undefined): number | undefined => ms && ms / 1000

function trackOf(t: Raw, album?: AlbumContext): CatalogTrack | null {
  const its = named(t)
  if (!its) return null
  const artists = trackArtists(t)
  const on = albumContextOf(t, album)
  return {
    ...its,
    artists: artists.map((x) => x.name),
    artistId: artists[0]?.id || undefined,
    album: on.title || undefined,
    albumId: on.id || undefined,
    albumArtist: on.artists[0],
    durationS: secondsOf(count(t, 'duration.totalMilliseconds', 'trackDuration.totalMilliseconds')),
    trackNumber: count(t, 'trackNumber'),
    discNumber: count(t, 'discNumber'),
    releaseDate: on.date,
    explicit: at(t, 'contentRating.label') === 'EXPLICIT',
    coverUrl: on.cover,
    url: `${SITE}/track/${its.id}`,
    ids: { spotify: its.id },
  }
}

function albumOf(a: Raw): CatalogAlbum | null {
  const its = named(a)
  if (!its) return null
  const artists = artistsIn(at(a, 'artists'))
  return {
    ...its,
    artists: artists.map((x) => x.name),
    artistId: artists[0]?.id || undefined,
    kind: KINDS[str(a.type || a.albumType).toUpperCase()] ?? 'album',
    releaseDate: date(a.date),
    trackCount: count(a, 'tracks.totalCount', 'tracksV2.totalCount'),
    coverUrl: image(a.coverArt),
    url: `${SITE}/album/${its.id}`,
    ids: { spotify: its.id },
  }
}

function playlistOf(p: Raw): CatalogPlaylist | null {
  const its = named(p)
  if (!its) return null
  return {
    ...its,
    owner: str(at(p, 'ownerV2.data.name') ?? at(p, 'owner.name')) || undefined,
    description: str(p.description) || undefined,
    trackCount: count(p, 'content.totalCount'),
    coverUrl: image(at(p, 'images.items.0')) ?? image(at(p, 'imagesV2.items.0')),
    url: `${SITE}/playlist/${its.id}`,
  }
}

function artistOf(a: Raw): CatalogArtist | null {
  const id = str(a.id) || idOfUri(a.uri)
  const name = str(at(a, 'profile.name') ?? a.name)
  if (!id || !name) return null
  return { id, name, imageUrl: image(at(a, 'visuals.avatarImage')), url: `${SITE}/artist/${id}`, ids: { spotify: id } }
}

const present = <T>(items: (T | null)[]): T[] => items.filter((i): i is T => i !== null)
const dataOf = (item: Raw): Raw => ((at(item, 'item.data') ?? item.data ?? item) as Raw)

// ── reading ─────────────────────────────────────────────────────────────────

const QUERIES = {
  search: 'fcad5a3e0d5af727fb76966f06971c19cfa2275e6ff7671196753e008611873c',
  track: '612585ae06ba435ad26369870deaae23b5c8800a256cd8a57e08eddc25a37294',
  album: 'b9bfabef66ed756e5e13f68a942deb60bd4125ec1f1be8cc42769dc0259b4b10',
  playlist: 'bb67e0af06e8d6f52b531f97468ee4acd44cd0f82b988e15c2ea47b1148efc77',
  artist: '446130b4a0aa6522a686aafccddb0ae849165b5e0436fd802f96e0243617b5d8',
  home: '3a67ee0ea6abad2ebad2e588a9aa130fc98d6b553f5b05ac6467503d02133bdc',
  discography: '5e07d323febb57b4a56a42abbf781490e58764aa45feb6e3dc0591564fc56599',
}

export const ID = /^[A-Za-z0-9]{22}$/

export async function fetchTrack(id: string): Promise<CatalogTrack | null> {
  if (!ID.test(id)) return null
  const answer = await gql<Raw>('getTrack', { uri: `spotify:track:${id}` }, QUERIES.track)
  const t = at(answer, 'data.trackUnion') as Raw | undefined
  const track = t && t.name ? trackOf(t) : null
  if (!track) return null
  // Its ISRC and its disc are in Spotify's other answer: it is a track without them too.
  const more = await trackDetails(id).catch(() => null)
  return { ...track, isrc: more?.isrc, discNumber: track.discNumber ?? more?.discNumber }
}

/** Every page of a paged list, 1,000 an ask, as the web player asks. */
async function pages(ask: (offset: number) => Promise<{ items: Raw[]; total: number }>): Promise<Raw[]> {
  const all: Raw[] = []
  for (let offset = 0, round = 0; round < 50; round++, offset += 1000) {
    const { items, total } = await ask(offset)
    all.push(...items)
    if (items.length < 1000 || all.length >= total) break
  }
  return all
}

export async function fetchAlbum(id: string): Promise<CatalogAlbumDetail | null> {
  if (!ID.test(id)) return null
  let head: Raw | undefined
  const items = await pages(async (offset) => {
    const answer = await gql<Raw>('getAlbum', { uri: `spotify:album:${id}`, locale: '', offset, limit: 1000 }, QUERIES.album)
    const album = at(answer, 'data.albumUnion') as Raw | undefined
    head ??= album
    return { items: list(at(album, 'tracksV2.items')), total: Number(at(album, 'tracksV2.totalCount') ?? 0) }
  })
  const album = head ? albumOf({ ...head, id }) : null
  if (!album) return null
  const context = { id, title: album.title, cover: album.coverUrl, date: album.releaseDate, artists: album.artists }
  const upc = await upcOf(id).catch(() => undefined)
  return { ...album, upc, tracks: present(items.map((item, i) => withNumber(trackOf((item.track as Raw) ?? {}, context), i + 1))) }
}

function withNumber(t: CatalogTrack | null, n: number): CatalogTrack | null {
  return t ? { ...t, trackNumber: t.trackNumber ?? n } : null
}

export async function fetchPlaylist(id: string): Promise<CatalogPlaylistDetail | null> {
  if (!ID.test(id)) return null
  let head: Raw | undefined
  const items = await pages(async (offset) => {
    const answer = await gql<Raw>('fetchPlaylist', { uri: `spotify:playlist:${id}`, offset, limit: 1000, enableWatchFeedEntrypoint: false }, QUERIES.playlist)
    const playlist = at(answer, 'data.playlistV2') as Raw | undefined
    head ??= playlist
    return { items: list(at(playlist, 'content.items')), total: Number(at(playlist, 'content.totalCount') ?? 0) }
  })
  const playlist = head ? playlistOf({ ...head, id }) : null
  if (!playlist) return null
  return { ...playlist, trackCount: items.length, tracks: present(items.map((item) => trackOf((at(item, 'itemV2.data') as Raw) ?? {}))) }
}

export async function fetchArtist(id: string): Promise<CatalogArtistDetail | null> {
  if (!ID.test(id)) return null
  const overview = await gql<Raw>('queryArtistOverview', { uri: `spotify:artist:${id}`, locale: '' }, QUERIES.artist)
  const a = at(overview, 'data.artistUnion') as Raw | undefined
  const artist = a ? artistOf({ ...a, id }) : null
  if (!a || !artist) return null
  const releases: CatalogAlbum[] = []
  for (let offset = 0; offset < 1000; offset += 50) {
    const answer = await gql<Raw>('queryArtistDiscographyAll', { uri: `spotify:artist:${id}`, offset, limit: 50, order: 'DATE_DESC' }, QUERIES.discography).catch(() => null)
    const items = list(at(answer, 'data.artistUnion.discography.all.items'))
    releases.push(...present(items.map((item) => albumOf((at(item, 'releases.items.0') as Raw) ?? {}))))
    if (items.length < 50) break
  }
  return {
    ...artist,
    biography: htmlToText(str(at(a, 'profile.biography.text'))) || undefined,
    albums: releases,
    topTracks: present(list(at(a, 'discography.topTracks.items')).map((item) => trackOf((item.track as Raw) ?? {}))),
  }
}

// ── search ──────────────────────────────────────────────────────────────────

export async function search({ text, types, limit, offset }: SearchQuery): Promise<SearchResults> {
  const answer = await gql<Raw>(
    'searchDesktop',
    { searchTerm: text, offset, limit, numberOfTopResults: 5, includeAudiobooks: false, includeArtistHasConcertsField: false, includePreReleases: true, includeAuthors: false },
    QUERIES.search,
  )
  const found = (at(answer, 'data.searchV2') as Raw | undefined) ?? {}
  const out: SearchResults = {}
  const items = (...paths: string[]) => paths.map((p) => list(at(found, p))).find((l) => l.length) ?? []
  if (types.includes('track')) out.tracks = present(items('tracksV2.items', 'tracks.items').map((i) => trackOf((at(i, 'item.data') ?? i.track ?? i.data) as Raw)))
  if (types.includes('album')) out.albums = present(items('albumsV2.items', 'albums.items').map((i) => albumOf(dataOf(i))))
  if (types.includes('artist')) out.artists = present(items('artists.items').map((i) => artistOf(dataOf(i))))
  if (types.includes('playlist')) out.playlists = present(items('playlists.items').map((i) => playlistOf(dataOf(i))))
  return out
}

// ── links ───────────────────────────────────────────────────────────────────

const TYPES = ['track', 'album', 'playlist', 'artist']

/** What a spotify: link names. */
function parseUri(text: string): { type: string; id: string } | null {
  const parts = text.split(':').filter(Boolean)
  if (parts.length === 3 && TYPES.includes(parts[1]!)) return { type: parts[1]!, id: parts[2]! }
  if (parts.length === 5 && parts[1] === 'user' && parts[3] === 'playlist') return { type: 'playlist', id: parts[4]! }
  return null
}

/** What an open.spotify.com or play.spotify.com path names, a locale's
 * intl- and an embed's part left out. */
function parsePath(path: string): { type: string; id: string } | null {
  let parts = path.split('/').filter(Boolean)
  if (parts[0]?.startsWith('intl-')) parts = parts.slice(1)
  if (parts[0] === 'embed') parts = parts.slice(1)
  if (parts.length === 2 && TYPES.includes(parts[0]!)) return { type: parts[0]!, id: parts[1]! }
  if (parts.length === 4 && parts[2] === 'playlist') return { type: 'playlist', id: parts[3]! }
  return null
}

/** What a Spotify link names: an address, an embed's uri, or spotify:. */
function parseLink(link: string): { type: string; id: string } | null {
  const text = link.trim()
  if (text.toLowerCase().startsWith('spotify:')) return parseUri(text)
  const address = parseUrl(text)
  if (address?.host === 'embed.spotify.com') {
    const uri = urlParam(address, 'uri')
    return uri ? parseLink(uri) : null
  }
  return address?.host === 'open.spotify.com' || address?.host === 'play.spotify.com' ? parsePath(address.path) : null
}

export async function resolve(link: string): Promise<LinkResult | null> {
  const parsed = parseLink(link)
  if (!parsed) return null
  switch (parsed.type) {
    case 'track': {
      const track = await fetchTrack(parsed.id)
      return track ? { type: 'track', track } : null
    }
    case 'album': {
      const album = await fetchAlbum(parsed.id)
      return album ? { type: 'album', album } : null
    }
    case 'playlist': {
      const playlist = await fetchPlaylist(parsed.id)
      return playlist ? { type: 'playlist', playlist } : null
    }
    case 'artist': {
      const artist = await fetchArtist(parsed.id)
      return artist ? { type: 'artist', artist } : null
    }
  }
  return null
}

// ── what is on its home page ────────────────────────────────────────────────

export interface HomePart {
  title: string
  tracks: CatalogTrack[]
  albums: CatalogAlbum[]
  playlists: CatalogPlaylist[]
}

function homePart(section: Raw): HomePart {
  const items = list(at(section, 'sectionItems.items')).map((item) => (at(item, 'content.data') as Raw | undefined) ?? {})
  const of = <T>(type: string, read: (item: Raw) => T | null) => present(items.filter((item) => item.__typename === type).map(read))
  return { title: str(at(section, 'data.title.text')), tracks: of('Track', (item) => trackOf(item)), albums: of('Album', albumOf), playlists: of('Playlist', playlistOf) }
}

/** The parts of the home page Spotify shows someone it does not know. */
export async function home(): Promise<HomePart[]> {
  const answer = await gql<Raw>('home', { timeZone: 'UTC' }, QUERIES.home)
  return list(at(answer, 'data.home.sectionContainer.sections.items')).map(homePart).filter(({ title }) => title)
}
