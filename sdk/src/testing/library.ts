// The library and the members' listening as the mock host answers them
// (API 0.1.14): pages of what a test seeds, filtered and ordered as the server
// does, and from 0.1.18 an item by its id, a search and the members
// (reads.ts); a song's lyrics, a member's plays, top lists and what they play
// now, and the writes and asks made in a member's name, kept for the test to
// read. Each is held to what a server
// refuses: a member's own only with their yes (`yes`; left out, every member
// said yes to everything), their own playlists only (never a smart one or
// another's), 200 songs or marks a call, and their daily limit of songs
// asked for.

import type {
  AcquireAsk,
  Album,
  Artist,
  ForUser,
  Genre,
  ItemRef,
  ListOptions,
  ListPage,
  Lyrics,
  NowListening,
  PermissionName,
  Play,
  Playlist,
  PlaylistEdit,
  Song,
  TopItem,
  User,
  WantedSong,
} from '../api/index'
import { SongstressError } from '../api/common'
import { listAsked, listed, opens, pageOf, readsOf, type Kind } from './reads'

/** A playlist as a test seeds it: its songs by id, whose it is, smart or not. One with no `ownerId` that is not
 * `public` is one of the server's shared ones, read with a member's yes to `listening.playlists`. */
export interface MockPlaylist extends Playlist {
  /** Its songs' ids, in order. */
  songIds?: string[]
  /** A smart playlist, which no extension changes. */
  smart?: boolean
}

/** The library and the members' listening, as a test seeds them. */
export interface MockLibrary {
  songs?: Song[]
  albums?: Album[]
  artists?: Artist[]
  genres?: Genre[]
  playlists?: MockPlaylist[]
  /** Each song's lyrics, by its id. */
  lyrics?: Record<string, Lyrics>
  /** The members' plays, newest first. */
  plays?: (Play & ForUser)[]
  /** Each member's top lists, by kind. */
  top?: Record<string, Partial<Record<TopItem['kind'], TopItem[]>>>
  /** What each member plays now. */
  now?: Record<string, NowListening | null>
  /** Each member's own yeses: what the code may read and do of theirs. Left out, every member said yes to everything. */
  yes?: Record<string, PermissionName[]>
  /** The members listening privately now: what they play is told to no extension, whatever yes it holds
   * (`listening.now` answers null, and no renderer's context holds the song playing). */
  privately?: string[]
  /** The songs a member may ask for a day (`library.acquire`); left out, no limit. */
  dailyAdds?: number
  /** Each member's favourites at the start, as `type:id` (`song:s1`): what `liked` keeps (API 0.1.18).
   * `library.setFavorite` changes them. */
  favorites?: Record<string, string[]>
  /** The server's members, what `users.get` and `users.list` answer (API 0.1.18). Left out, the members the
   * seed names (the test's own, `member`, and each one `yes`, `plays`, `now`, `top`, `privately`,
   * `favorites` and a playlist's owner name), each named by their id. */
  users?: User[]
}

/** What the code did in members' names, for a test to read. */
export interface MockLibraryState {
  /** Each member's favourites, as `type:id`. */
  readonly favorites: Readonly<Record<string, readonly string[]>>
  /** Each member's ratings, by `type:id`. */
  readonly ratings: Readonly<Record<string, Readonly<Record<string, number>>>>
  /** The playlists, as they are now. */
  readonly playlists: readonly MockPlaylist[]
  /** Every ask of `library.acquire`, in order. */
  readonly asked: readonly { userId: string; songs: WantedSong[]; jobId: string }[]
}

const refuse = (code: 'invalid' | 'permission-denied' | 'limit-exceeded', message: string) => new SongstressError(code, message)

/** An extension's own limit on the songs it asks for in one member's name. */
const ACQUIRED_PER_DAY = 100
const ACQUIRES_PER_MINUTE = 2
const DAY_MS = 24 * 60 * 60 * 1000
const MAX_WANTED_TEXT = 300

/** A wanted song held to the server's shapes: one line of text a field, an ISRC and a MusicBrainz id of theirs. */
function wantedShape(song: WantedSong, i: number): void {
  const texts = [song.title, song.artist, song.album].filter((text): text is string => typeof text === 'string')
  const control = (text: string) => [...text].some((ch) => ch.charCodeAt(0) < 32 || ch.charCodeAt(0) === 127)
  if (texts.some((text) => text.length > MAX_WANTED_TEXT || control(text))) {
    throw refuse('invalid', `song ${i + 1}: a title, an artist and an album are one line of at most ${MAX_WANTED_TEXT} characters`)
  }
  if (song.isrc && !/^[A-Z]{2}[A-Z0-9]{3}[0-9]{7}$/.test(song.isrc.trim().toUpperCase().replaceAll('-', ''))) throw refuse('invalid', `song ${i + 1}: no ISRC`)
  if (song.musicBrainzId && !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(song.musicBrainzId.trim().toLowerCase())) {
    throw refuse('invalid', `song ${i + 1}: no MusicBrainz id`)
  }
}

/** Whether what `userId` plays may be told an extension that holds `listening.read`: they said yes to it, and do
 * not listen privately (testdata/data/contexts.json). */
export const playingTold = (seed: MockLibrary, said: SaidYes, userId: string): boolean =>
  !seed.privately?.includes(userId) && said(userId, 'listening.read')

/** Whether a member said yes to a permission (the mock host's grants, which host.setGranted changes). */
type SaidYes = (userId: string, permission: PermissionName) => boolean

/** The members a seed names, each named by their id: what `users` answers when the test names none. */
function membersOf(seed: MockLibrary, member: string): User[] {
  const ids = new Set([
    member,
    ...Object.keys(seed.yes ?? {}),
    ...(seed.plays ?? []).map((play) => play.userId),
    ...Object.keys(seed.now ?? {}),
    ...Object.keys(seed.top ?? {}),
    ...(seed.privately ?? []),
    ...Object.keys(seed.favorites ?? {}),
    ...(seed.playlists ?? []).flatMap((playlist) => playlist.ownerId ?? []),
  ])
  return [...ids].map((id) => ({ id, name: id }))
}

/** The mock's library: its answers, and what a test reads of it. `played` are the songs the player holds
 * beside the library's, which a read by id finds too, as a play action does. */
export function createLibrary(seed: MockLibrary, said: SaidYes, member: () => string, side: 'server' | 'client' = 'server', played: () => readonly Song[] = () => []) {
  const playlists: MockPlaylist[] = (seed.playlists ?? []).map((p) => ({ ...p, songIds: [...(p.songIds ?? [])] }))
  const favorites: Record<string, string[]> = Object.fromEntries(Object.entries(seed.favorites ?? {}).map(([userId, marks]) => [userId, [...marks]]))
  const ratings: Record<string, Record<string, number>> = {}
  const asked: { userId: string; songs: WantedSong[]; jobId: string; at: number }[] = []
  const songs = new Map((seed.songs ?? []).map((song) => [song.id, song]))
  let made = 0

  // The member a call is about: named on the server, else the test's own.
  const whose = (user?: Partial<ForUser>) => user?.userId ?? member()
  const needs = (userId: string, permission: PermissionName) => {
    if (!said(userId, permission)) throw refuse('permission-denied', `${userId} has not said yes to ${permission}`)
  }
  const page = <T>(items: readonly T[], options?: { offset?: number; limit?: number }): ListPage<T> => pageOf(items, options)
  // A page of the catalogue, its order and filters the server's (reads.ts), the member's own read with their yes.
  const ordered = <T extends Song | Album | Artist>(kind: Kind, items: readonly T[], options: ListOptions & Partial<ForUser> = {}) => {
    const userId = whose(options)
    for (const permission of listAsked(kind, options)) needs(userId, permission)
    const type = kind.slice(0, -1)
    const liked = (item: T) => favorites[userId]?.includes(`${type}:${item.id}`) === true
    return page(listed(kind, items, options, liked), options)
  }
  const own = (id: string, userId: string) => {
    const playlist = playlists.find((p) => p.id === id)
    if (!playlist) throw refuse('invalid', 'there is no such playlist that the member can open')
    if (playlist.smart) throw refuse('invalid', 'it is a smart playlist, which no extension changes')
    if (playlist.ownerId !== userId) throw refuse('invalid', "it is not one of the member's own playlists: an extension changes only those")
    return playlist
  }
  const writing = (user: ForUser | undefined) => {
    if (!user?.userId) throw refuse('invalid', "a change is made in someone's name: name the member as { userId }")
    needs(user.userId, 'library.write')
    return user.userId
  }
  const edited = (playlist: MockPlaylist, changed: number, missing: string[] = []): PlaylistEdit => ({
    playlist: { ...withoutSongs(playlist), songCount: playlist.songIds?.length ?? 0 },
    songs: changed,
    missing,
  })
  const idsOf = (ids: string[], least: number) => {
    if (!Array.isArray(ids) || ids.length < least || ids.length > 200) throw refuse('invalid', `${least} to 200 song ids`)
    return { found: ids.filter((id) => songs.has(id)), missing: ids.filter((id) => !songs.has(id)) }
  }

  const playlistsOpen = (userId: string) => said(userId, 'listening.playlists')
  const answers: Record<string, (...args: never[]) => unknown> = {
    ...readsOf({
      songs: () => [...songs.values(), ...played().filter((song) => !songs.has(song.id))],
      albums: seed.albums ?? [],
      artists: seed.artists ?? [],
      playlists: () => playlists,
      users: () => seed.users ?? membersOf(seed, member()),
      playlistsOpen,
      shown: withoutSongs,
    }),
    'library.listSongs': (options?: ListOptions & Partial<ForUser>) => ordered('songs', seed.songs ?? [], options),
    'library.listAlbums': (options?: ListOptions & Partial<ForUser>) => ordered('albums', seed.albums ?? [], options),
    'library.listArtists': (options?: ListOptions & Partial<ForUser>) => ordered('artists', seed.artists ?? [], options),
    'library.listGenres': (options?: { offset?: number; limit?: number }) => page(seed.genres ?? [], options),
    'library.listPlaylists': (options?: { offset?: number; limit?: number } & Partial<ForUser>) => {
      // In an app the member signed in; on the server the one named, if any.
      const userId = side === 'client' ? member() : options?.userId
      return page(playlists.filter((playlist) => opens(playlist, userId, { playlistsOpen })).map(withoutSongs), options)
    },
    'library.getLyrics': (songId: string) => seed.lyrics?.[songId] ?? null,
    'listening.history': (options?: { before?: string; limit?: number } & Partial<ForUser>) => {
      const userId = whose(options)
      needs(userId, 'listening.history')
      const theirs = (seed.plays ?? []).filter((play) => play.userId === userId && (!options?.before || play.playedAt < options.before))
      const limit = Math.min(Math.max(options?.limit ?? 50, 1), 100)
      const shown = theirs.slice(0, limit).map(({ userId: _user, ...play }) => play)
      return shown.length < theirs.length ? { plays: shown, next: shown.at(-1)?.playedAt } : { plays: shown }
    },
    'listening.top': (kind: TopItem['kind'], options?: { period?: string; limit?: number } & Partial<ForUser>) => {
      const userId = whose(options)
      needs(userId, 'listening.history')
      return (seed.top?.[userId]?.[kind] ?? []).slice(0, Math.min(Math.max(options?.limit ?? 10, 1), 50))
    },
    'listening.now': (user?: ForUser) => {
      const userId = whose(user)
      needs(userId, 'listening.read')
      return seed.privately?.includes(userId) ? null : (seed.now?.[userId] ?? null)
    },
    'library.setFavorite': (items: ItemRef[], favorite: boolean, user: ForUser) => {
      const userId = writing(user)
      if (!Array.isArray(items) || items.length === 0 || items.length > 200) throw refuse('invalid', '1 to 200 items')
      const marks = new Set(favorites[userId] ?? [])
      for (const item of items) marks[favorite ? 'add' : 'delete'](`${item.type}:${item.id}`)
      favorites[userId] = [...marks]
    },
    'library.setRating': (item: ItemRef, rating: number, user: ForUser) => {
      const userId = writing(user)
      if (!Number.isInteger(rating) || rating < 0 || rating > 5) throw refuse('invalid', 'a rating is 0 to 5 stars')
      ;(ratings[userId] ??= {})[`${item.type}:${item.id}`] = rating
    },
    'library.createPlaylist': (name: string, ids: string[], user: ForUser) => {
      const userId = writing(user)
      if (!name?.trim()) throw refuse('invalid', 'a playlist needs a name')
      const { found, missing } = idsOf(ids, 0)
      const playlist: MockPlaylist = { id: `mock-playlist-${++made}`, name: name.trim(), ownerId: userId, public: false, songIds: found }
      playlists.push(playlist)
      return edited(playlist, found.length, missing)
    },
    'library.updatePlaylist': (id: string, change: { name?: string; description?: string }, user: ForUser) => {
      const playlist = own(id, writing(user))
      if (change.name !== undefined && !change.name.trim()) throw refuse('invalid', 'a playlist needs a name')
      Object.assign(playlist, change.name === undefined ? {} : { name: change.name.trim() }, change.description === undefined ? {} : { description: change.description })
      return withoutSongs(playlist)
    },
    'library.addToPlaylist': (id: string, ids: string[], user: ForUser) => {
      const playlist = own(id, writing(user))
      const { found, missing } = idsOf(ids, 1)
      if (found.length === 0) throw refuse('invalid', 'none of those ids is a song of the library')
      playlist.songIds?.push(...found)
      return edited(playlist, found.length, missing)
    },
    'library.removeFromPlaylist': (id: string, ids: string[], user: ForUser) => {
      const playlist = own(id, writing(user))
      idsOf(ids, 1)
      const taken = new Set(ids)
      const before = playlist.songIds?.length ?? 0
      playlist.songIds = (playlist.songIds ?? []).filter((songId) => !taken.has(songId))
      return edited(playlist, before - playlist.songIds.length)
    },
    'library.movePlaylistSong': (id: string, move: { from: number; to: number; songId: string }, user: ForUser) => {
      const playlist = own(id, writing(user))
      const list = playlist.songIds ?? []
      if (move.from < 0 || move.to < 0 || move.from >= list.length || move.to >= list.length) throw refuse('invalid', 'a place is outside the playlist')
      if (list[move.from] !== move.songId) throw refuse('invalid', 'the song at that place is not the one named: the playlist changed, read it again')
      list.splice(move.to, 0, ...list.splice(move.from, 1))
    },
    'library.deletePlaylist': (id: string, user: ForUser) => {
      own(id, writing(user))
      playlists.splice(playlists.findIndex((p) => p.id === id), 1)
    },
    'library.acquire': (wanted: WantedSong[], user: ForUser): AcquireAsk => {
      if (!user?.userId) throw refuse('invalid', "songs are asked for in someone's name: name the member as { userId }")
      needs(user.userId, 'library.acquire')
      if (!Array.isArray(wanted) || wanted.length === 0 || wanted.length > 50) throw refuse('invalid', '1 to 50 songs')
      wanted.forEach(wantedShape)
      const now = Date.now()
      const theirs = asked.filter((ask) => ask.userId === user.userId)
      const today = theirs.filter((ask) => now - ask.at < DAY_MS).reduce((total, ask) => total + ask.songs.length, 0)
      // The extension's own limit, whatever the member's: a hundred songs a
      // day and two asks a minute (as the server holds it).
      if (today + wanted.length > ACQUIRED_PER_DAY) throw refuse('limit-exceeded', `${ACQUIRED_PER_DAY} songs a day at most in one member's name`)
      if (theirs.filter((ask) => now - ask.at < 60_000).length >= ACQUIRES_PER_MINUTE) {
        throw refuse('limit-exceeded', `at most ${ACQUIRES_PER_MINUTE} asks for songs a minute in one member's name`)
      }
      if (seed.dailyAdds !== undefined && today + wanted.length > seed.dailyAdds) {
        throw refuse('limit-exceeded', 'the member asked for as many songs as this server allows a day')
      }
      const ask = { userId: user.userId, songs: [...wanted], jobId: `mock-job-${asked.length + 1}`, at: now }
      asked.push(ask)
      return { jobId: ask.jobId }
    },
  }
  return { answers, state: (): MockLibraryState => ({ favorites, ratings, playlists, asked }) }
}

function withoutSongs({ songIds: _songs, smart: _smart, ...playlist }: MockPlaylist): Playlist {
  return playlist
}
