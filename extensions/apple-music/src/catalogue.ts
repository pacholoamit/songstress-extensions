// Apple Music's catalogue: its songs, albums, playlists and artists, by
// search, by id or by link, and its charts.
//
// A port of the Mornye "apple-music" extension 1.5.9 (Copyright 2026 zarzet,
// LGPL-3.0-only; see NOTICE).

import {
  unescapeHtml,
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
import { catalog, catalogAt } from './session'

/** The id of its source, as the manifest's `providers` have it. */
export const SOURCE = 'apple-music'

const COVER = 1200

// ── Apple's shapes, and Songstress's ────────────────────────────────────────

interface Artwork {
  url?: string
}

export interface Resource {
  id?: string
  type?: string
  href?: string
  attributes?: Record<string, unknown> & { artwork?: Artwork; url?: string; name?: string }
  relationships?: Record<string, { data?: Resource[]; next?: string }>
  views?: Record<string, { data?: Resource[] }>
}

export interface Listing {
  data?: Resource[]
  next?: string
  results?: Record<string, { data?: Resource[] }>
}

export const s = (value: unknown): string => (typeof value === 'string' ? value : value === undefined || value === null ? '' : String(value))

function art(artwork: Artwork | undefined): string | undefined {
  return artwork?.url ? artwork.url.replace('{w}', String(COVER)).replace('{h}', String(COVER)) : undefined
}

function first(resource: Resource | undefined, relationship: string): Resource | undefined {
  return resource?.relationships?.[relationship]?.data?.[0]
}

export function albumIdOf(song: Resource): string | undefined {
  return first(song, 'albums')?.id ?? /\/album\/[^/]+\/(\d+)/.exec(s(song.attributes?.url))?.[1]
}

/** The first of these that says anything. */
const say = (...values: unknown[]): string | undefined => values.map(s).find(Boolean)

/** What everything of Apple's has: its id, its name, its picture, its page. */
function named({ id, attributes: a = {} }: Resource): { id: string; title: string; coverUrl?: string; url?: string } | null {
  return id && a.name ? { id, title: s(a.name), coverUrl: art(a.artwork), url: say(a.url) } : null
}

const creditOf = ({ attributes: a = {} }: Resource): string[] => (a.artistName ? [s(a.artistName)] : [])

/** What a song's album says of it, when the album is known. */
function onAlbum(song: Resource, album: Resource = {}): Pick<CatalogTrack, 'album' | 'albumId' | 'albumArtist' | 'releaseDate' | 'artistId'> {
  const { attributes: a = {} } = song
  const { attributes: of = {} } = album
  return {
    album: say(of.name, a.albumName),
    albumId: album.id ?? albumIdOf(song),
    albumArtist: say(a.albumArtistName, of.artistName),
    releaseDate: say(of.releaseDate, a.releaseDate),
    artistId: say(first(song, 'artists')?.id, first(album, 'artists')?.id),
  }
}

export function songOf(song: Resource, album?: Resource): CatalogTrack | null {
  const its = named(song)
  if (!its) return null
  const { attributes: a = {} } = song
  return {
    ...its,
    artists: creditOf(song),
    ...onAlbum(song, album),
    durationS: Number(a.durationInMillis ?? 0) / 1000 || undefined,
    trackNumber: Number(a.trackNumber ?? 0) || undefined,
    discNumber: Number(a.discNumber ?? 0) || undefined,
    isrc: say(a.isrc),
    explicit: a.contentRating === 'explicit',
    coverUrl: its.coverUrl ?? art(album?.attributes?.artwork),
    ids: { itunes: its.id },
  }
}

/** Apple writes an EP's kind into its name, "Knights of Cydonia - EP". */
function kindOf(a: Record<string, unknown>): CatalogAlbum['kind'] {
  if (a.isCompilation === true) return 'compilation'
  if (/ - EP$/.test(s(a.name))) return 'ep'
  if (a.isSingle === true) return 'single'
  return 'album'
}

function albumOf(album: Resource): CatalogAlbum | null {
  const its = named(album)
  if (!its) return null
  const { attributes: a = {} } = album
  return {
    ...its,
    artists: creditOf(album),
    artistId: first(album, 'artists')?.id,
    kind: kindOf(a),
    releaseDate: say(a.releaseDate),
    trackCount: Number(a.trackCount ?? 0) || undefined,
    explicit: a.contentRating === 'explicit',
    upc: say(a.upc),
    ids: { itunes: its.id },
  }
}

function descriptionOf(a: Record<string, unknown>): string | undefined {
  const d = a.description as { standard?: string; short?: string } | undefined
  const plain = unescapeHtml(s(d?.standard || d?.short).replace(/<[^>]+>/g, '')).trim()
  return plain || undefined
}

function playlistOf(playlist: Resource): CatalogPlaylist | null {
  const its = named(playlist)
  const { attributes: a = {} } = playlist
  return its && { ...its, owner: say(a.curatorName), description: descriptionOf(a) }
}

function artistOf(artist: Resource): CatalogArtist | null {
  const its = named(artist)
  return its && { id: its.id, name: its.title, imageUrl: its.coverUrl, url: its.url, ids: { itunes: its.id } }
}

export const present = <T>(items: (T | null)[]): T[] => items.filter((i): i is T => i !== null)

// ── reading ─────────────────────────────────────────────────────────────────

const ALBUM_EXTEND = { extend: 'artistUrl,trackCount,upc' }

/** Every item of a relationship, its next pages followed. */
async function all(resource: Resource, relationship: string): Promise<Resource[]> {
  const rel = resource.relationships?.[relationship]
  const items = [...(rel?.data ?? [])]
  let next = rel?.next
  for (let pages = 0; next?.startsWith('/v1/catalog/') && pages < 50; pages++) {
    const listing = await catalogAt<Listing>(`https://amp-api.music.apple.com${next}`).catch(() => null)
    if (!listing?.data?.length) break
    items.push(...listing.data)
    next = listing.next
  }
  return items
}

/** The albums of songs, 25 at a time, by id, without the songs of each,
 * which Apple sends along unless told not to (seven times the answer). */
async function albumsOf(songs: Resource[], front?: string): Promise<Map<string, Resource>> {
  const ids = [...new Set(songs.map(albumIdOf).filter((id): id is string => !!id))]
  const out = new Map<string, Resource>()
  for (let at = 0; at < ids.length; at += 25) {
    const listing = await catalog<Listing>('albums', { ids: ids.slice(at, at + 25).join(','), include: 'artists', 'omit[resource]': 'autos', ...ALBUM_EXTEND }, front).catch(() => null)
    for (const album of listing?.data ?? []) if (album.id) out.set(album.id, album)
  }
  return out
}

/** A song and its album, as Apple has them. */
export async function readSong(id: string, front?: string): Promise<{ song: Resource; album?: Resource } | null> {
  if (!/^\d+$/.test(id)) return null
  const listing = await catalog<Listing>(`songs/${id}`, { include: 'albums,artists', ...ALBUM_EXTEND }, front)
  const song = listing?.data?.[0]
  if (!song) return null
  const albums = await albumsOf([song], front)
  return { song, album: albums.get(albumIdOf(song) ?? '') }
}

export async function fetchTrack(id: string, front?: string): Promise<CatalogTrack | null> {
  const found = await readSong(id, front)
  return found && songOf(found.song, found.album)
}

export async function fetchAlbum(id: string, front?: string): Promise<CatalogAlbumDetail | null> {
  if (!/^\d+$/.test(id)) return null
  const listing = await catalog<Listing>(`albums/${id}`, { include: 'tracks,artists', ...ALBUM_EXTEND }, front)
  const album = listing?.data?.[0]
  const head = album ? albumOf(album) : null
  if (!album || !head) return null
  const songs = await all(album, 'tracks')
  return { ...head, tracks: present(songs.map((song) => songOf(song, album))) }
}

export async function fetchPlaylist(id: string, front?: string): Promise<CatalogPlaylistDetail | null> {
  if (!/^pl\.[A-Za-z0-9.-]+$/.test(id)) return null
  const listing = await catalog<Listing>(`playlists/${id}`, { include: 'tracks' }, front)
  const playlist = listing?.data?.[0]
  const head = playlist ? playlistOf(playlist) : null
  if (!playlist || !head) return null
  const songs = await all(playlist, 'tracks')
  const albums = await albumsOf(songs, front)
  return { ...head, trackCount: songs.length, tracks: present(songs.map((song) => songOf(song, albums.get(albumIdOf(song) ?? '')))) }
}

export async function fetchArtist(id: string, front?: string): Promise<CatalogArtistDetail | null> {
  if (!/^\d+$/.test(id)) return null
  const listing = await catalog<Listing>(`artists/${id}`, { include: 'albums', 'limit[albums]': 100, views: 'top-songs' }, front)
  const artist = listing?.data?.[0]
  const head = artist ? artistOf(artist) : null
  if (!artist || !head) return null
  const top = artist.views?.['top-songs']?.data ?? []
  const albums = await albumsOf(top, front)
  return {
    ...head,
    albums: present((await all(artist, 'albums')).map(albumOf)),
    topTracks: present(top.map((song) => songOf(song, albums.get(albumIdOf(song) ?? '')))),
  }
}

// ── search ──────────────────────────────────────────────────────────────────

const TYPES = { track: 'songs', album: 'albums', artist: 'artists', playlist: 'playlists' } as const

export async function search({ text: term, types, limit, offset }: SearchQuery): Promise<SearchResults> {
  const asked = types.map((t) => TYPES[t as keyof typeof TYPES]).filter(Boolean)
  const listing = await catalog<Listing>('search', { term, types: asked.join(','), limit: Math.min(limit, 25), offset })
  const results = listing?.results ?? {}
  const songs = results.songs?.data ?? []
  const albums = songs.length ? await albumsOf(songs) : new Map<string, Resource>()
  const out: SearchResults = {}
  if (types.includes('track')) out.tracks = present(songs.map((song) => songOf(song, albums.get(albumIdOf(song) ?? ''))))
  if (types.includes('album')) out.albums = present((results.albums?.data ?? []).map(albumOf))
  if (types.includes('artist')) out.artists = present((results.artists?.data ?? []).map(artistOf))
  if (types.includes('playlist')) out.playlists = present((results.playlists?.data ?? []).map(playlistOf))
  return out
}

// ── links ───────────────────────────────────────────────────────────────────

/** An Apple Music address: its storefront, what it names and the id. */
function parseLink(url: string): { front: string; type: string; id: string } | null {
  const match = /music\.apple\.com\/([a-z]{2})\/(album|playlist|artist|song)\/(?:[^/?#]*\/)?([a-z0-9.-]+)/i.exec(url)
  if (!match) return null
  const songId = urlParam(url, 'i')
  if (match[2] === 'album' && /^\d+$/.test(songId)) return { front: match[1]!.toLowerCase(), type: 'song', id: songId }
  return { front: match[1]!.toLowerCase(), type: match[2]!.toLowerCase(), id: match[3]! }
}

export async function resolve(url: string): Promise<LinkResult | null> {
  const link = parseLink(url)
  if (!link) return null
  switch (link.type) {
    case 'song': {
      const track = await fetchTrack(link.id, link.front)
      return track ? { type: 'track', track } : null
    }
    case 'album': {
      const album = await fetchAlbum(link.id, link.front)
      return album ? { type: 'album', album } : null
    }
    case 'playlist': {
      const playlist = await fetchPlaylist(link.id, link.front)
      return playlist ? { type: 'playlist', playlist } : null
    }
    case 'artist': {
      const artist = await fetchArtist(link.id, link.front)
      return artist ? { type: 'artist', artist } : null
    }
  }
  return null
}

// ── charts ──────────────────────────────────────────────────────────────────

export interface Charts {
  songs: CatalogTrack[]
  albums: CatalogAlbum[]
  playlists: CatalogPlaylist[]
  /** The hundred songs played most today, in the world and in each country. */
  daily: CatalogPlaylist[]
  cities: CatalogPlaylist[]
}

/** What is played most in the storefront. */
export async function charts(): Promise<Charts> {
  const answer = await catalog<{ results?: Record<string, { data?: Resource[] }[]> }>('charts', { types: 'songs,albums,playlists', limit: 20, with: 'dailyGlobalTopCharts,cityCharts' })
  const of = (name: string): Resource[] => answer?.results?.[name]?.[0]?.data ?? []
  return {
    songs: present(of('songs').map((song) => songOf(song))),
    albums: present(of('albums').map(albumOf)),
    playlists: present(of('playlists').map(playlistOf)),
    daily: present(of('dailyGlobalTopCharts').map(playlistOf)),
    cities: present(of('cityCharts').map(playlistOf)),
  }
}
