// The library's reads as the server answers them (apps/pocketbase/internal/extensions/callbacks.go and
// callbacks_reads.go, over musicserver/library), from what the test seeded: a song, an album, an artist or a
// playlist by its id, an album's or a playlist's songs, a search, the members, and the catalogue's lists with every
// filter and order a list takes.

import type { Album, Artist, ListOptions, ListPage, LibrarySearchResults, Playlist, Song, User } from '../api/index'
import { SongstressError } from '../api/common'

/** The catalogue's three lists. */
export type Kind = 'songs' | 'albums' | 'artists'
type Item = Song | Album | Artist

const invalid = (message: string) => new SongstressError('invalid', message)

/** Text as the catalogue keeps it for a search (catalog.Normalize): marks and accents gone, an apostrophe or a dot
 * joining the letters around it, anything else that is no letter or digit a gap, lower case. */
const normalized = (text: string): string =>
  text
    .normalize('NFKD')
    .replace(/\p{M}|['’‘ʼ`´.]/gu, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()

/** What a search finds an item by (the catalogue's search_text): a song by its title, artist and album, an album
 * by its name and artist, an artist by its name. */
const SEARCHED: Record<Kind, (item: Item) => string> = {
  songs: (item) => `${(item as Song).title} ${(item as Song).artist} ${(item as Song).album ?? ''}`,
  albums: (item) => `${(item as Album).name} ${(item as Album).artist}`,
  artists: (item) => (item as Artist).name,
}

/** Whether an item holds every word of a query, in any order, case and accents aside (the server's search). An
 * empty query holds everything. */
function holdsEvery(kind: Kind, query: string | undefined): (item: Item) => boolean {
  const terms = normalized(query ?? '').split(' ').filter(Boolean)
  return (item) => {
    const text = normalized(SEARCHED[kind](item))
    return terms.every((term) => text.includes(term))
  }
}

type Key = (item: Item) => string | number
const nocase = (text: string | undefined) => (text ?? '').toLowerCase()
const byName: Key = (item) => nocase((item as Album).name ?? (item as Song).title)
const year = (item: Item): number => (item as Song).year ?? 0
const duration: Key = (item) => (item as Song).durationS ?? 0

/** The catalogue's orders by kind, each its keys (the server's sortNames over the library's sorts). Null: an
 * order of a fact the mock has no value of (when each was added, a random draw), which keeps the seed's order. */
const SORTS: Record<Kind, Readonly<Record<string, readonly Key[] | null>>> = {
  songs: {
    name: [byName],
    artist: [(item) => nocase((item as Song).artist), (item) => nocase((item as Song).album), (item) => (item as Song).disc ?? 0, (item) => (item as Song).track ?? 0],
    recentlyAdded: null,
    year: [year],
    duration: [duration],
    random: null,
  },
  albums: {
    name: [byName],
    artist: [(item) => nocase((item as Album).artist), year],
    recentlyAdded: null,
    year: [year],
    songCount: [(item) => (item as Album).songCount ?? 0],
    duration: [duration],
    random: null,
  },
  artists: { name: [byName], recentlyAdded: null, songCount: null, random: null },
}

/** The orders of the member's own: which yes each needs. They keep the seed's order in the mock. */
const MEMBER_SORTS: Readonly<Record<string, 'listening.history' | 'listening.read'>> = {
  playCount: 'listening.history',
  lastPlayed: 'listening.history',
  rating: 'listening.read',
  starred: 'listening.read',
}

/** Items in a sort's order, the id after its keys so equal ones keep one order, as the server orders a page. */
function sorted<T extends Item>(items: T[], keys: readonly Key[]): T[] {
  const compare = (a: string | number, b: string | number) => (a < b ? -1 : a > b ? 1 : 0)
  return items.sort((a, b) => {
    for (const key of keys) {
      const by = compare(key(a), key(b))
      if (by !== 0) return by
    }
    return compare(a.id, b.id)
  })
}

/** What a list's options ask of the member, refused as the server refuses an order a list does not have; the
 * yeses the asked order and filter need. */
export function listAsked(kind: Kind, options: ListOptions): ('listening.history' | 'listening.read')[] {
  if (options.order !== undefined && options.order !== 'asc' && options.order !== 'desc') throw invalid('order is asc or desc')
  const needed: ('listening.history' | 'listening.read')[] = []
  const sort = options.sort ?? 'name'
  if (MEMBER_SORTS[sort]) needed.push(MEMBER_SORTS[sort])
  else if (!(sort in SORTS[kind])) throw invalid(`${kind} are not sorted by "${sort}"`)
  if (options.liked) needed.push('listening.read')
  return needed
}

/** The years a list keeps, low to high, an open end unbounded (the library's yearRange); none when neither is
 * past 0. */
function yearsOf(options: ListOptions): [number, number] | undefined {
  const from = options.fromYear ?? 0
  const to = options.toYear ?? 0
  if (from <= 0 && to <= 0) return undefined
  const top = to === 0 ? 9999 : to
  return from > top ? [top, from] : [from, top]
}

/** A list of the catalogue as the server keeps and orders it: the items holding every word of `query`, of
 * `genre` (songs and albums, any case), from `fromYear` to `toYear` (songs and albums; no year is year 0, as the
 * library keeps it), the member's favourites when `liked`, in the order asked. */
export function listed<T extends Item>(kind: Kind, items: readonly T[], options: ListOptions, liked: (item: T) => boolean): T[] {
  let kept = items.filter(holdsEvery(kind, options.query))
  if (options.genre && kind !== 'artists') kept = kept.filter((item) => nocase((item as Song).genre) === nocase(options.genre))
  const years = kind === 'artists' ? undefined : yearsOf(options)
  if (years) kept = kept.filter((item) => year(item) >= years[0] && year(item) <= years[1])
  if (options.liked) kept = kept.filter(liked)
  const keys = SORTS[kind][options.sort ?? 'name']
  if (keys) sorted(kept, keys)
  return options.order === 'desc' ? kept.reverse() : kept
}

/** A page of a list, held to the server's window: from `offset` (0 at least), `limit` items (50 when none is
 * given, 100 at most), the next page's offset while there is one. */
export function pageOf<T>(items: readonly T[], options?: { offset?: number; limit?: number }): ListPage<T> {
  const offset = Math.max(options?.offset ?? 0, 0)
  const limit = options?.limit !== undefined && options.limit > 0 ? Math.min(options.limit, 100) : 50
  const shown = items.slice(offset, offset + limit)
  const next = offset + shown.length
  return next < items.length && shown.length > 0 ? { items: shown, total: items.length, nextOffset: next } : { items: shown, total: items.length }
}

/** An id as the server takes it: text, not empty. */
function idOf(id: unknown): string {
  if (typeof id !== 'string' || id === '') throw invalid('an id is text')
  return id
}

/** A playlist as the mock keeps it. */
interface Kept extends Playlist {
  songIds?: string[]
  smart?: boolean
}

/** What the reads read: the library's songs (the player's too, which a play action names), its albums, artists,
 * genres and playlists, its members, and whether a member said yes to the extension's `listening.playlists`. */
export interface ReadsOf {
  songs(): readonly Song[]
  albums: readonly Album[]
  artists: readonly Artist[]
  playlists(): readonly Kept[]
  users(): readonly User[]
  playlistsOpen(userId: string): boolean
  shown(playlist: Kept): Playlist
}

/** Whether code that runs for `userId` opens a playlist, by the server's rule: a public one; once they said yes to
 * `listening.playlists`, their own and one of the server's shared ones, which nobody owns. */
export function opens(playlist: Playlist, userId: string | undefined, of: Pick<ReadsOf, 'playlistsOpen'>): boolean {
  if (playlist.public || userId === undefined) return playlist.public === true
  return (!playlist.ownerId || playlist.ownerId === userId) && of.playlistsOpen(userId)
}

/** The member a call names as `{ userId }`, refused as the server refuses `{}` or a member that is no text. */
function namedIn(options: unknown, at: number): string | undefined {
  if (options === undefined || options === null) return undefined
  const userId = (options as { userId?: unknown }).userId
  if (typeof userId !== 'string' || userId === '') throw invalid(`argument ${at} names a member as { userId }`)
  return userId
}

/** The server's answers to the library's reads by id, its search and its members. */
export function readsOf(of: ReadsOf): Record<string, (...args: never[]) => unknown> {
  const byId = <T extends { id: string }>(items: readonly T[], id: unknown): T | null => {
    const wanted = idOf(id)
    return items.find((item) => item.id === wanted) ?? null
  }
  // The playlist, or null for one the member doesn't open.
  const playlistAsked = (id: unknown, options: unknown): Kept | null => {
    const playlist = byId(of.playlists(), id)
    const userId = namedIn(options, 2)
    return playlist && opens(playlist, userId, of) ? playlist : null
  }
  const songsOf = (ids: readonly string[]) => ids.flatMap((id) => of.songs().find((song) => song.id === id) ?? [])
  return {
    'library.getSong': (id: string) => byId(of.songs(), id),
    'library.getAlbum': (id: string) => byId(of.albums, id),
    'library.getArtist': (id: string) => byId(of.artists, id),
    'library.getAlbumSongs': (id: string) => {
      const album = idOf(id)
      const keys: Key[] = [(song) => (song as Song).disc ?? 0, (song) => (song as Song).track ?? 0, (song) => nocase((song as Song).title)]
      return sorted(of.songs().filter((song) => song.albumId === album), keys)
    },
    'library.getPlaylist': (id: string, options?: { userId: string }) => {
      const playlist = playlistAsked(id, options)
      return playlist ? of.shown(playlist) : null
    },
    'library.getPlaylistSongs': (id: string, options?: { userId: string }) => songsOf(playlistAsked(id, options)?.songIds ?? []),
    'library.search': (text: string, options?: { types?: string[]; limit?: number }) => searched(of, text, options),
    'users.get': (id: string) => {
      if (typeof id !== 'string') throw invalid('argument 1 is text')
      return of.users().find((user) => user.id === id) ?? null
    },
    'users.list': () => [...of.users()].sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0)),
  }
}

/** library.search: songs, albums and artists holding every word, each by name, `limit` of each kind asked (20 when
 * none is given, 100 at most), the kinds `types` names (all three when none). */
function searched(of: ReadsOf, text: unknown, options?: { types?: string[]; limit?: number }): LibrarySearchResults {
  if (text !== undefined && text !== null && typeof text !== 'string') throw invalid('argument 1 is text')
  const limit = options?.limit !== undefined && options.limit > 0 ? Math.min(options.limit, 100) : 20
  const types = options?.types?.length ? options.types : ['song', 'album', 'artist']
  const found = <T extends Item>(kind: Kind, items: readonly T[], type: string): T[] =>
    types.includes(type) ? sorted(items.filter(holdsEvery(kind, text ?? undefined)), [byName]).slice(0, limit) : []
  return { songs: found('songs', of.songs(), 'song'), albums: found('albums', of.albums, 'album'), artists: found('artists', of.artists, 'artist') }
}
