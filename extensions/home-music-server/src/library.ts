// The account's music: found by what a person types, or opened by its id.

import {
  bestMatch,
  foldText,
  nullIfMissing,
  type CatalogAlbum,
  type CatalogAlbumDetail,
  type CatalogArtistDetail,
  type CatalogPlaylistDetail,
  type CatalogTrack,
  type SearchQuery,
  type SearchResults,
  type TrackQuery,
} from 'songstress/server'
import { albumOf, artistOf, playlistOf, trackOf, type Item } from './items'
import { ask, openSession } from './session'

/** The id of its source, as the manifest's `providers` have it. */
export const SOURCE = 'jellyfin'

interface Page {
  Items?: Item[]
  TotalRecordCount?: number
}

type Params = Record<string, string | number | boolean | undefined>
type Reader<T> = (base: string, item: Item) => T | null

/** What Jellyfin leaves out of a list unless asked, and what it need not send. */
const LEAN = { fields: 'ProviderIds,ChildCount', enableUserData: false, imageTypeLimit: 1, enableImageTypes: 'Primary' }
/** With each song's file: its format and quality. Several times the size, so not for a playlist of thousands. */
const WITH_AUDIO = { ...LEAN, fields: 'ProviderIds,ChildCount,MediaSources' }

/** Songs a page holds, and the most of one album or playlist: what Songstress keeps of an answer. */
const PAGE = 200
const MOST = 5000
/** Songs of one word's search looked through for the rest of the words. */
const LOOKED_THROUGH = 200

const IS_ID = /^[0-9a-f]{32}$/i
/** An id as Jellyfin writes it; null for anything else, which would ask for another address. */
const idOf = (id: string): string | null => (IS_ID.test(id.replace(/-/g, '')) ? id.replace(/-/g, '') : null)

const items = (params: Params) => ask<Page>('/Items', { recursive: true, ...WITH_AUDIO, ...params })

function read<T>(base: string, page: Page | null, reader: Reader<T>): T[] {
  return (page?.Items ?? []).map((item) => reader(base, item)).filter((one) => one !== null)
}

/** Every page of a list, up to the most Songstress keeps. */
async function all(path: string, params: Params): Promise<Item[]> {
  const found: Item[] = []
  for (;;) {
    const page = (await ask<Page>(path, { ...params, startIndex: found.length, limit: PAGE })).Items ?? []
    found.push(...page)
    if (page.length < PAGE || found.length >= MOST) return found
  }
}

// ── search ──────────────────────────────────────────────────────────────────

/** Songs whose title, artist and album together hold every word: Jellyfin looks for the whole text in a title alone,
 * so "low tide the test tones" finds nothing there. Each word is looked for apart, and the songs found read for the rest. */
async function byEveryWord(text: string): Promise<Item[]> {
  const words = [...new Set(foldText(text).split(' ').filter(Boolean))]
  if (words.length < 2) return []
  const pages = await Promise.all(words.slice(0, 6).map((searchTerm) => items({ includeItemTypes: 'Audio', searchTerm, limit: LOOKED_THROUGH })))
  const found = new Map(pages.flatMap((page) => page.Items ?? []).map((item) => [item.Id, item]))
  return [...found.values()].filter((item) => {
    const said = ` ${foldText([item.Name, ...(item.Artists ?? []), item.AlbumArtist, item.Album].join(' '))} `
    return words.every((word) => said.includes(` ${word}`))
  })
}

const BY_ARTIST = { Audio: 'artistIds', MusicAlbum: 'albumArtistIds' } as const

/** Songs or albums by their name, else those of the artists the text names. Which of the two a search is stays the
 * same from page to page: a name's own count says it, past its last page too. */
async function named(kind: keyof typeof BY_ARTIST, { text, limit, offset }: SearchQuery): Promise<Page> {
  const found = await items({ includeItemTypes: kind, searchTerm: text, limit, startIndex: offset })
  if (found.TotalRecordCount) return found
  const artists = (await ask<Page>('/Artists', { ...LEAN, searchTerm: text, limit: 5 })).Items ?? []
  const ids = artists.map((artist) => artist.Id).filter(Boolean).join(',')
  if (ids) return items({ includeItemTypes: kind, [BY_ARTIST[kind]]: ids, sortBy: 'SortName', limit, startIndex: offset })
  return kind === 'Audio' ? { Items: (await byEveryWord(text)).slice(offset, offset + limit) } : {}
}

export async function search(query: SearchQuery): Promise<SearchResults> {
  const { base } = await openSession()
  const { text, types, limit, offset } = query
  const page = { ...LEAN, searchTerm: text, limit, startIndex: offset }
  const wants = (type: (typeof types)[number]) => types.includes(type)
  const [tracks, albums, artists, playlists] = await Promise.all([
    wants('track') ? named('Audio', query) : null,
    wants('album') ? named('MusicAlbum', query) : null,
    wants('artist') ? ask<Page>('/Artists', page) : null,
    wants('playlist') ? ask<Page>('/Items', { recursive: true, includeItemTypes: 'Playlist', ...page }) : null,
  ])
  return {
    tracks: read(base, tracks, trackOf),
    albums: read(base, albums, albumOf),
    artists: read(base, artists, artistOf),
    playlists: read(base, playlists, playlistOf),
  }
}

/** The account's own song that is the one asked for: a namesake by someone else is none. */
export async function findSong(song: TrackQuery, least: number): Promise<Item | null> {
  if (!song.title.trim()) return null
  const page = await items({ includeItemTypes: 'Audio', searchTerm: song.title, limit: LOOKED_THROUGH })
  const songs = (page.Items ?? []).filter((item) => item.Type === 'Audio')
  const tags = (item: Item) => {
    const track = trackOf('', item)
    return { title: track?.title ?? '', artist: track?.artists.join(', ') ?? '', album: track?.album, durationS: track?.durationS }
  }
  return bestMatch(song, songs, tags, least)
}

// ── by id ───────────────────────────────────────────────────────────────────

/** One item whole; null when there is no such item, or it is not this user's to see. */
export async function openItem(id: string): Promise<Item | null> {
  const known = idOf(id)
  return known ? nullIfMissing(() => ask<Item>(`/Items/${known}`), [400, 404]) : null
}

/** One item as `reader` reads it, with the address it was read at. */
async function opened<T>(id: string, reader: Reader<T>): Promise<{ base: string; one: T; item: Item } | null> {
  const { base } = await openSession()
  const item = await openItem(id)
  const one = item && reader(base, item)
  return one ? { base, one, item } : null
}

export async function track(id: string): Promise<CatalogTrack | null> {
  return (await opened(id, trackOf))?.one ?? null
}

export async function album(id: string): Promise<CatalogAlbumDetail | null> {
  const found = await opened(id, albumOf)
  if (!found) return null
  const songs = await all('/Items', { recursive: true, ...WITH_AUDIO, parentId: found.one.id, includeItemTypes: 'Audio', sortBy: 'ParentIndexNumber,IndexNumber,SortName' })
  const tracks = read(found.base, { Items: songs }, trackOf)
  return { ...found.one, trackCount: tracks.length, tracks }
}

export async function playlist(id: string): Promise<CatalogPlaylistDetail | null> {
  const found = await opened(id, playlistOf)
  if (!found) return null
  const songs = await nullIfMissing(() => all(`/Playlists/${found.one.id}/Items`, LEAN), [400, 404])
  if (!songs) return null
  const tracks = read(found.base, { Items: songs }, trackOf)
  return { ...found.one, trackCount: tracks.length, tracks: tracks.map((one, at) => ({ ...one, trackNumber: at + 1 })) }
}

export async function artist(id: string): Promise<CatalogArtistDetail | null> {
  const found = await opened(id, artistOf)
  if (!found) return null
  const [albums, top] = await Promise.all([
    items({ ...LEAN, includeItemTypes: 'MusicAlbum', albumArtistIds: found.one.id, sortBy: 'ProductionYear,SortName', sortOrder: 'Descending', limit: PAGE }),
    items({ includeItemTypes: 'Audio', artistIds: found.one.id, sortBy: 'PlayCount,SortName', sortOrder: 'Descending,Ascending', limit: 20 }),
  ])
  return { ...found.one, biography: found.item.Overview?.trim() || undefined, albums: read(found.base, albums, albumOf), topTracks: read(found.base, top, trackOf) }
}

/** The albums last added, the newest first. */
export async function newAlbums(limit: number): Promise<CatalogAlbum[]> {
  const { base } = await openSession()
  return read(base, await items({ ...LEAN, includeItemTypes: 'MusicAlbum', sortBy: 'DateCreated,SortName', sortOrder: 'Descending', limit }), albumOf)
}
