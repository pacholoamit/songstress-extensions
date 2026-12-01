// The library as an extension sees it: plain facts about songs, albums,
// artists and playlists. Nothing of one member's own (their likes, their play
// counts) and nothing of the server's disk (file paths) is in these shapes.
// Lengths are in seconds everywhere in the API.

import type { ForUser } from './data'
import type { WantedSong } from './hooks'
import type { LyricsLine } from './providers'

/** A song of the library. */
export interface Song {
  /** Its library id. */
  id: string
  /** Its title. */
  title: string
  /** The artist as the song's tags credit them. */
  artist: string
  /** Its artist's library id. */
  artistId?: string
  /** Its album's name. */
  album?: string
  /** Its album's library id. */
  albumId?: string
  /** Its length, in seconds. */
  durationS?: number
  /** Its place on its album. */
  track?: number
  /** Its disc. */
  disc?: number
  /** The year it came out. */
  year?: number
  /** Its genre. */
  genre?: string
  /** The recording's ISRC, when its tags carry one. */
  isrc?: string
  /** The recording's MusicBrainz id, when its tags carry one. */
  musicBrainzId?: string
}

/** An album of the library. */
export interface Album {
  /** Its library id. */
  id: string
  /** Its name. */
  name: string
  /** Its artist's name. */
  artist: string
  /** Its artist's library id. */
  artistId?: string
  /** The year it came out. */
  year?: number
  /** Its genre. */
  genre?: string
  /** How many songs it holds. */
  songCount?: number
  /** Its length, in seconds. */
  durationS?: number
  /** The release group's MusicBrainz id, when the tags carry one. */
  musicBrainzId?: string
}

/** An artist of the library. */
export interface Artist {
  /** Its library id. */
  id: string
  /** Its name. */
  name: string
  /** How many albums the library holds of theirs. */
  albumCount?: number
  /** Its MusicBrainz id. */
  musicBrainzId?: string
}

/** A playlist. */
export interface Playlist {
  /** Its library id. */
  id: string
  /** Its name. */
  name: string
  /** What the playlist's owner wrote about it. */
  description?: string
  /** The member it belongs to. */
  ownerId?: string
  /** Every member can see it. */
  public?: boolean
  /** How many songs it holds. */
  songCount?: number
  /** Its length, in seconds. */
  durationS?: number
}

/** A member of the server: an id and the name they show. */
export interface User {
  /** The member's id. */
  id: string
  /** The member's display name. */
  name: string
}

/** What a library search found. */
export interface LibrarySearchResults {
  /** The songs found. */
  songs: Song[]
  /** The albums found. */
  albums: Album[]
  /** The artists found. */
  artists: Artist[]
}

/** A genre of the library, as a genre's menu (`genre/context`) hands its
 * command: by its name, which is its id. */
export interface Genre {
  /** The genre's name, as the library spells it. */
  name: string
  /** How many songs it holds, where the library counts them (`listGenres`). */
  songCount?: number
  /** How many albums it holds, where the library counts them (`listGenres`). */
  albumCount?: number
}

/** A song, an album or an artist by its type and id: what a favourite or a
 * rating is set on. */
export interface ItemRef {
  /** What it is. */
  type: 'song' | 'album' | 'artist'
  /** Its library id. */
  id: string
}

/** What a change to a playlist did. */
export interface PlaylistEdit {
  /** The playlist as it is now. */
  playlist: Playlist
  /** How many songs the change added or took out. */
  songs: number
  /** The ids given that were no song of the library. */
  missing: string[]
}

/** Which page of a list: `offset` items in, `limit` of them (1 to 100, 50
 * when left out). */
export interface PageOptions {
  /** How many items to pass by first; 0 when left out. */
  offset?: number
  /** How many to answer, 1 to 100; 50 when left out. */
  limit?: number
}

/** One page of a list, and how many the whole list holds. */
export interface ListPage<Item> {
  /** The page's items, in order. */
  items: Item[]
  /** How many match in all. */
  total: number
  /** The `offset` of the next page; left out at the end. */
  nextOffset?: number
}

/** The orders of the catalogue's own facts. `recentlyAdded` is "added lately". */
export type CatalogueSort = 'name' | 'artist' | 'recentlyAdded' | 'year' | 'songCount' | 'duration' | 'random'

/** The orders of one member's own listening: `rating` and `starred` (their
 * marks) under `listening.read`, `playCount` and `lastPlayed` (their past)
 * under `listening.history`. On the server they name the member with `{ userId }`. */
export type MemberSort = 'playCount' | 'lastPlayed' | 'rating' | 'starred'

/** What a page of songs, albums or artists holds, and its order. */
export interface ListOptions extends PageOptions {
  /** Its order; `name` when left out. A `MemberSort` is the member's own. */
  sort?: CatalogueSort | MemberSort
  /** Up or down; each sort's own way when left out. */
  order?: 'asc' | 'desc'
  /** Words every item holds. */
  query?: string
  /** Only this genre's, by its name. */
  genre?: string
  /** Only from this year on (songs and albums). */
  fromYear?: number
  /** Only up to this year (songs and albums). */
  toYear?: number
  /** Only the member's favourites (`listening.read`). */
  liked?: boolean
}

/** A song's lyrics as the library holds them. */
export interface Lyrics {
  /** Whether each line says when it is sung. */
  synced: boolean
  /** Its language, when the lyrics say. */
  lang?: string
  /** The lines, in order; each `startS` where it is sung, when synced. */
  lines: LyricsLine[]
}

/** An acquisition asked for: its job, which Activity shows as the member's own. */
export interface AcquireAsk {
  /** The job's id. */
  jobId: string
}

/** A kind of thing the library holds. */
export type LibraryType = 'song' | 'album' | 'artist' | 'playlist'

/** Reading the library from code that runs in an app: as the member signed
 * in, through the server, with the permissions and the yes the server entry
 * needs. Permission `library.read` (and the member's own yes where a call
 * reads what is theirs). */
export interface ClientLibrary {
  /** A page of the library's songs. A `MemberSort` or `liked` reads the
   * member's own listening, with their yes to `listening.read` (`rating`,
   * `starred`, `liked`) or `listening.history` (`playCount`, `lastPlayed`).
   * @param options - The page, its order and what it holds.
   * @example
   * ```ts
   * import { songstress } from 'songstress/client'
   *
   * const added = await songstress.library.listSongs({ sort: 'recentlyAdded', order: 'desc', limit: 10 })
   * console.log(`${added.total} songs; the newest is ${added.items[0]?.title ?? 'none'}`)
   * ```
   */
  listSongs(options?: ListOptions): Promise<ListPage<Song>>
  /** A page of the library's albums, as `listSongs`.
   * @param options - The page, its order and what it holds.
   * @example
   * ```ts
   * import { songstress } from 'songstress/client'
   *
   * const page = await songstress.library.listAlbums({ genre: 'Jazz', sort: 'year', limit: 20 })
   * for (const album of page.items) console.log(album.year, album.name)
   * ```
   */
  listAlbums(options?: ListOptions): Promise<ListPage<Album>>
  /** A page of the library's artists, as `listSongs` (years do not apply).
   * @param options - The page, its order and what it holds.
   * @example
   * ```ts
   * import { songstress } from 'songstress/client'
   *
   * const page = await songstress.library.listArtists({ query: 'davis' })
   * console.log(page.items.map((artist) => artist.name).join(', '))
   * ```
   */
  listArtists(options?: ListOptions): Promise<ListPage<Artist>>
  /** A page of the library's genres, by name, with how much each holds.
   * @param options - The page.
   * @example
   * ```ts
   * import { songstress } from 'songstress/client'
   *
   * const genres = await songstress.library.listGenres({ limit: 100 })
   * const biggest = [...genres.items].sort((a, b) => (b.songCount ?? 0) - (a.songCount ?? 0))[0]
   * console.log(biggest?.name ?? 'no genres')
   * ```
   */
  listGenres(options?: PageOptions): Promise<ListPage<Genre>>
  /** A page of the playlists the member can open: the public ones, and their
   * own, private ones too, once they said yes to `listening.playlists`.
   * @param options - The page.
   * @example
   * ```ts
   * import { songstress } from 'songstress/client'
   *
   * const playlists = await songstress.library.listPlaylists()
   * console.log(playlists.items.map((playlist) => playlist.name))
   * ```
   */
  listPlaylists(options?: PageOptions): Promise<ListPage<Playlist>>
  /** A song's lyrics as the library holds them (the file's own and those
   * Songstress found before), synced ones first; null for a song with none.
   * It never starts a search for them.
   * @param songId - The song's library id.
   * @example
   * ```ts
   * import { songstress } from 'songstress/client'
   *
   * songstress.hooks.onTrackChange(async (song) => {
   *   const lyrics = song ? await songstress.library.getLyrics(song.id) : null
   *   console.log(lyrics?.synced ? `${lyrics.lines.length} synced lines` : 'no synced lyrics')
   * })
   * ```
   */
  getLyrics(songId: string): Promise<Lyrics | null>
}

/** The library from the server entry: reading it (permission
 * `library.read`), changing one member's own in their name (permission
 * `library.write`, which each member says yes to for themselves), and asking
 * for songs in a member's name (permission `library.acquire`, the same). */
export interface Library extends ClientLibrary {
  /** The song with this id, or null when the library has none.
   * @param id - The song's library id.
   * @example
   * ```ts
   * import { songstress } from 'songstress/server'
   *
   * songstress.hooks.onLibraryChange(async (change) => {
   *   for (const id of change.added) {
   *     const song = await songstress.library.getSong(id)
   *     if (song) console.log(`new: ${song.artist} - ${song.title}`)
   *   }
   * })
   * ```
   */
  getSong(id: string): Promise<Song | null>
  /** The album with this id, or null when the library has none.
   * @param id - The album's library id.
   * @example
   * ```ts
   * import { songstress } from 'songstress/server'
   *
   * songstress.hooks.onPlay(async (song) => {
   *   const album = song.albumId ? await songstress.library.getAlbum(song.albumId) : null
   *   if (album) console.log(`${album.name} (${album.year ?? 'year unknown'}), ${album.songCount ?? 0} songs`)
   * })
   * ```
   */
  getAlbum(id: string): Promise<Album | null>
  /** The artist with this id, or null when the library has none.
   * @param id - The artist's library id.
   * @example
   * ```ts
   * import { songstress } from 'songstress/server'
   *
   * songstress.hooks.onPlay(async (song) => {
   *   const artist = song.artistId ? await songstress.library.getArtist(song.artistId) : null
   *   if (artist) console.log(`${artist.name}: ${artist.albumCount ?? 0} albums in the library`)
   * })
   * ```
   */
  getArtist(id: string): Promise<Artist | null>
  /** A playlist by its id: a public one, or, given `{ userId }`, that
   * member's own, private ones too, once they said yes to the extension's
   * `listening.playlists` (a yes to their `listening.read` is not one).
   * Null for any other, and for one that does not exist.
   * @param id - The playlist's library id.
   * @param options - The member whose own playlists may be read too.
   * @example
   * ```ts
   * import { songstress } from 'songstress/server'
   *
   * songstress.ui.panels.register('playlist-note', async (context) => {
   *   const playlist = context.playlist ? await songstress.library.getPlaylist(context.playlist.id, { userId: context.userId }) : null
   *   return playlist ? { children: [{ type: 'text', text: playlist.description ?? playlist.name }] } : null
   * })
   * ```
   */
  getPlaylist(id: string, options?: ForUser): Promise<Playlist | null>
  /** An album's songs, in order.
   * @param albumId - The album's library id.
   * @example
   * ```ts
   * import { songstress } from 'songstress/server'
   *
   * songstress.hooks.onPlay(async (song) => {
   *   if (!song.albumId) return
   *   const songs = await songstress.library.getAlbumSongs(song.albumId)
   *   const next = songs[songs.findIndex((one) => one.id === song.id) + 1]
   *   if (next) console.log(`next on the album: ${next.title}`)
   * })
   * ```
   */
  getAlbumSongs(albumId: string): Promise<Song[]>
  /** A playlist's songs, in order, on the terms of `getPlaylist`: empty for
   * a playlist it would not read.
   * @param playlistId - The playlist's library id.
   * @param options - The member whose own playlists may be read too.
   * @example
   * ```ts
   * import { songstress } from 'songstress/server'
   *
   * declare const playlistId: string // a playlist's library id
   * declare const userId: string // the member it may belong to
   *
   * const songs = await songstress.library.getPlaylistSongs(playlistId, { userId })
   * const minutes = Math.round(songs.reduce((total, song) => total + (song.durationS ?? 0), 0) / 60)
   * console.log(`${songs.length} songs, ${minutes} minutes`)
   * ```
   */
  getPlaylistSongs(playlistId: string, options?: ForUser): Promise<Song[]>
  /** Searches songs, albums and artists by text. `limit` is for each kind
   * (20 when left out, 100 at most).
   * @param text - The words to search for.
   * @param options - Which kinds to find (`types`) and how many of each (`limit`).
   * @example
   * ```ts
   * import { songstress } from 'songstress/server'
   *
   * const found = await songstress.library.search('kind of blue', { types: ['song', 'album'], limit: 10 })
   * for (const album of found.albums) console.log(album.name, album.artist)
   * ```
   */
  search(text: string, options?: { types?: Exclude<LibraryType, 'playlist'>[]; limit?: number }): Promise<LibrarySearchResults>
  /** A page of the library's songs. Without `{ userId }`, the catalogue's
   * own orders only; with it, a `MemberSort` or `liked` reads that member's
   * own listening, once they said yes to `listening.read` (`rating`,
   * `starred`, `liked`) or `listening.history` (`playCount`, `lastPlayed`).
   * @param options - The page, its order, what it holds, and the member whose listening orders it.
   * @example
   * ```ts
   * import { songstress } from 'songstress/server'
   *
   * declare const userId: string // a member who said yes to listening.history
   *
   * const most = await songstress.library.listSongs({ sort: 'playCount', order: 'desc', limit: 5, userId })
   * console.log(most.items.map((song) => song.title))
   * ```
   */
  listSongs(options?: ListOptions & Partial<ForUser>): Promise<ListPage<Song>>
  /** A page of the library's albums, as `listSongs`.
   * @param options - The page, its order, what it holds, and the member whose listening orders it.
   * @example
   * ```ts
   * import { songstress } from 'songstress/server'
   *
   * const added = await songstress.library.listAlbums({ sort: 'recentlyAdded', order: 'desc', limit: 12 })
   * console.log(added.items.map((album) => `${album.artist} - ${album.name}`))
   * ```
   */
  listAlbums(options?: ListOptions & Partial<ForUser>): Promise<ListPage<Album>>
  /** A page of the library's artists, as `listSongs` (years do not apply).
   * @param options - The page, its order, what it holds, and the member whose listening orders it.
   * @example
   * ```ts
   * import { songstress } from 'songstress/server'
   *
   * declare const userId: string // a member who said yes to listening.read
   *
   * const liked = await songstress.library.listArtists({ liked: true, userId })
   * console.log(`${liked.total} favourite artists`)
   * ```
   */
  listArtists(options?: ListOptions & Partial<ForUser>): Promise<ListPage<Artist>>
  /** A page of the playlists: the public ones, and with `{ userId }` that
   * member's own beside them, private ones too, once they said yes to
   * `listening.playlists` (without the yes, the public ones).
   * @param options - The page, and the member whose own playlists are listed too.
   * @example
   * ```ts
   * import { songstress } from 'songstress/server'
   *
   * songstress.jobs.register('backup', async () => {
   *   for (const member of await songstress.users.list()) {
   *     const page = await songstress.library.listPlaylists({ limit: 100, userId: member.id })
   *     await songstress.storage.set('playlists', page.items.map((playlist) => playlist.id), { userId: member.id })
   *   }
   * })
   * ```
   */
  listPlaylists(options?: PageOptions & Partial<ForUser>): Promise<ListPage<Playlist>>
  /** Marks songs, albums or artists as the member's favourites, or takes the
   * mark away, as the heart in the app does (1 to 200 at once). It tells
   * every other extension's `onFavorite`, never this one's. Permission
   * `library.write`, and the member's own yes to it.
   * @param items - What to mark.
   * @param favorite - True to mark, false to take the mark away.
   * @param user - The member, in whose name it is done.
   * @example
   * ```ts
   * import { songstress } from 'songstress/server'
   *
   * declare const userId: string // a member who said yes to library.write
   *
   * await songstress.library.setFavorite([{ type: 'song', id: 's1' }, { type: 'album', id: 'al1' }], true, { userId })
   * ```
   */
  setFavorite(items: ItemRef[], favorite: boolean, user: ForUser): Promise<void>
  /** Rates a song, an album or an artist 1 to 5 stars for the member, or
   * clears the rating with 0. Permission `library.write`, and the member's
   * own yes to it.
   * @param item - What to rate.
   * @param rating - 1 to 5 stars, or 0 to clear it.
   * @param user - The member, in whose name it is done.
   * @example
   * ```ts
   * import { songstress } from 'songstress/server'
   *
   * declare const userId: string // a member who said yes to library.write
   *
   * await songstress.library.setRating({ type: 'song', id: 's1' }, 5, { userId })
   * ```
   */
  setRating(item: ItemRef, rating: 0 | 1 | 2 | 3 | 4 | 5, user: ForUser): Promise<void>
  /** Makes a playlist of the member's own, with up to 200 songs of the
   * library. Permission `library.write`, and the member's own yes to it.
   * @param name - Its name.
   * @param songIds - The library ids of its first songs, in order; 0 to 200.
   * @param user - The member it belongs to.
   * @example
   * ```ts
   * import { songstress } from 'songstress/server'
   *
   * declare const userId: string // a member who said yes to library.write
   *
   * const made = await songstress.library.createPlaylist('Road trip', ['s1', 's2'], { userId })
   * console.log(`${made.playlist.name}: ${made.songs} songs`)
   * ```
   */
  createPlaylist(name: string, songIds: string[], user: ForUser): Promise<PlaylistEdit>
  /** Renames one of the member's own playlists, or says what it is about.
   * Smart playlists and any other member's are out of reach (`invalid`), and
   * so are the name and description of their Liked Songs.
   * Permission `library.write`, and the member's own yes to it.
   * @param id - The playlist's library id.
   * @param change - Its new `name`, its `description`, or both.
   * @param user - The member it belongs to.
   * @example
   * ```ts
   * import { songstress } from 'songstress/server'
   *
   * declare const userId: string // a member who said yes to library.write
   *
   * await songstress.library.updatePlaylist('p1', { name: 'Road trip 2027' }, { userId })
   * ```
   */
  updatePlaylist(id: string, change: { name?: string; description?: string }, user: ForUser): Promise<Playlist>
  /** Adds library songs to the end of one of the member's own playlists,
   * 1 to 200 at once. Added to their Liked Songs, the songs are liked (it
   * holds the songs they like, newest first), as `setFavorite` does.
   * Permission `library.write`, and the member's own yes to it.
   * @param id - The playlist's library id.
   * @param songIds - The library ids of the songs, in order.
   * @param user - The member it belongs to.
   * @example
   * ```ts
   * import { songstress } from 'songstress/server'
   *
   * declare const userId: string // a member who said yes to library.write
   *
   * const added = await songstress.library.addToPlaylist('p1', ['s3', 's4'], { userId })
   * if (added.missing.length) console.log(`not in the library: ${added.missing.join(', ')}`)
   * ```
   */
  addToPlaylist(id: string, songIds: string[], user: ForUser): Promise<PlaylistEdit>
  /** Takes every place of each of these songs out of one of the member's own
   * playlists; taken out of their Liked Songs, the songs are unliked.
   * Permission `library.write`, and the member's own yes to it.
   * @param id - The playlist's library id.
   * @param songIds - The library ids of the songs.
   * @param user - The member it belongs to.
   * @example
   * ```ts
   * import { songstress } from 'songstress/server'
   *
   * declare const userId: string // a member who said yes to library.write
   *
   * await songstress.library.removeFromPlaylist('p1', ['s3'], { userId })
   * ```
   */
  removeFromPlaylist(id: string, songIds: string[], user: ForUser): Promise<PlaylistEdit>
  /** Moves the song at one place of the member's own playlist to another,
   * the others closing up behind it (places from 0, as `getPlaylistSongs`
   * answers them). A `songId` that is not the song at `from` is `invalid`,
   * so a playlist changed meanwhile is refused, never moved wrong.
   * Permission `library.write`, and the member's own yes to it.
   * @param id - The playlist's library id.
   * @param move - Where the song is (`from`, `songId`) and where it goes (`to`).
   * @param user - The member it belongs to.
   * @example
   * ```ts
   * import { songstress } from 'songstress/server'
   *
   * declare const userId: string // a member who said yes to library.write
   *
   * const songs = await songstress.library.getPlaylistSongs('p1', { userId })
   * const last = songs.length - 1
   * if (last > 0) await songstress.library.movePlaylistSong('p1', { from: last, to: 0, songId: songs[last]!.id }, { userId })
   * ```
   */
  movePlaylistSong(id: string, move: { from: number; to: number; songId: string }, user: ForUser): Promise<void>
  /** Deletes one of the member's own playlists; its songs stay in the
   * library. Their Liked Songs can't be deleted (`invalid`).
   * Permission `library.write`, and the member's own yes to it.
   * @param id - The playlist's library id.
   * @param user - The member it belongs to.
   * @example
   * ```ts
   * import { songstress } from 'songstress/server'
   *
   * declare const userId: string // a member who said yes to library.write
   *
   * await songstress.library.deletePlaylist('p1', { userId })
   * ```
   */
  deletePlaylist(id: string, user: ForUser): Promise<void>
  /** Asks for songs to be brought into the library in the member's name, as
   * their own Acquire does: each counts toward their daily limit and shows in
   * Activity as theirs, and `onAcquired` or `onAcquireFailed` tells how it
   * went. Songstress's own sources and their order find each one. 1 to 50 at
   * once; over the member's limit, `limit-exceeded`. Permission
   * `library.acquire`, and the member's own yes to it.
   * @param songs - The songs wanted, by their title and artist (and album, ISRC or MusicBrainz id when known).
   * @param user - The member who asks.
   * @example
   * ```ts
   * import { songstress } from 'songstress/server'
   *
   * declare const userId: string // a member who said yes to library.acquire
   *
   * const ask = await songstress.library.acquire([{ title: 'So What', artist: 'Miles Davis', album: 'Kind of Blue' }], { userId })
   * console.log(`asked: job ${ask.jobId}`)
   * ```
   */
  acquire(songs: WantedSong[], user: ForUser): Promise<AcquireAsk>
}

/** Reading who the members are. Server entry; permission `users.read`. */
export interface Users {
  /** The member with this id, or null when there is none.
   * @param id - The member's id.
   * @example
   * ```ts
   * import { songstress } from 'songstress/server'
   *
   * songstress.hooks.onScrobble(async (song, play) => {
   *   const member = await songstress.users.get(play.userId)
   *   console.log(`${member?.name ?? play.userId} played ${song.title}`)
   * })
   * ```
   */
  get(id: string): Promise<User | null>
  /** Every member of the server.
   * @example
   * ```ts
   * import { songstress } from 'songstress/server'
   *
   * songstress.jobs.register('weekly-note', async () => {
   *   for (const member of await songstress.users.list()) {
   *     await songstress.ui.notify({ title: 'Your week in music is ready' }, { userId: member.id })
   *   }
   * })
   * ```
   */
  list(): Promise<User[]>
}
