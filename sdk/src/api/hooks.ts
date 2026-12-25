// Hooks: what an extension can listen to. They tell what did happen, and
// nothing waits for a listener: no hook can stall, delay or cancel playback.
//
// The first argument of a listener is the thing itself, the second what is
// known about the moment:
//
//   songstress.hooks.onPlay((song) => { ... })
//
// A hook fires only when the manifest lists it under `hooks`, with the entry
// and the permission it needs: that list is how Songstress knows to start the
// code. Register at the top level of the entry, every time it starts.

import type { Awaitable, Disposable, JsonValue } from './common'
import type { Album, Artist, LibraryType, Playlist, Song, User } from './library'

/** A play as the server heard of it. */
export interface PlayEvent {
  /** The member who is listening. */
  userId: string
  /** When the song started, as an ISO 8601 time. */
  startedAt: string
  /** The app that reported it, when it said its name. */
  client?: string
}

/** A play that counted. */
export interface ScrobbleEvent {
  /** The member who listened. */
  userId: string
  /** When the play started, as an ISO 8601 time: the play's own time, not the
   * time it was reported. A phone that was offline reports late. */
  playedAt: string
  /** The app that reported it, when it said its name. */
  client?: string
}

/** A song, an album or an artist a member marked (a favourite, a rating), by its type. */
export type MarkedItem =
  | { type: 'song'; song: Song }
  | { type: 'album'; album: Album }
  | { type: 'artist'; artist: Artist }

/** What a member marked as a favourite, or no longer does. */
export type Favorite = MarkedItem

/** What `onFavorite` is told: a member marked a song, an album or an artist as a favourite, or took the mark away. */
export interface FavoriteEvent {
  /** The member who marked it. */
  userId: string
  /** True when it became a favourite, false when it stopped being one. */
  favorite: boolean
  /** When, as an ISO 8601 time. */
  at: string
}

/** What `onPlaylistChange` is told: a public playlist was created, changed or deleted. */
export interface PlaylistChangeEvent {
  /** What happened to the playlist. */
  change: 'created' | 'updated' | 'deleted'
  /** When, as an ISO 8601 time. */
  at: string
  /** Changes before this one may have been lost (the server stopped
   * without warning): read the playlists again. On the first change told
   * after such a stop. */
  overflow?: true
}

/** Songs that came into the library, changed or left it, by id. A large
 * change arrives as several calls. */
export interface LibraryChange {
  /** Ids of the songs that came in. */
  added: string[]
  /** Ids of the songs that changed. */
  changed: string[]
  /** Ids of the songs that left. */
  removed: string[]
  /** Changes were lost before this call (more than 20,000 tracks written
   * between two refreshes of the library's index, or the server stopping
   * between a scan and its refresh): read the library again. Told once,
   * the lists empty, when the server starts after a stop that may have lost
   * some. */
  overflow?: true
}

/** What `onRating` is told: a member gave a song, an album or an artist stars, or took them away. */
export interface RatingEvent {
  /** The member who rated it. */
  userId: string
  /** From 1 to 5 stars; 0 when the member took their rating away. */
  rating: number
  /** When, as an ISO 8601 time. */
  at: string
}

/** What `onAcquired` is told: a song came into the library through acquisition. */
export interface AcquiredEvent {
  /** The member who asked for it, when one did and they had said yes to
   * the extension's `listening.read`; left out otherwise. */
  userId?: string
  /** The source it came from, as Songstress names it. */
  source?: string
  /** When, as an ISO 8601 time. */
  at: string
}

/** A song that was looked for and not found. */
export interface WantedSong {
  /** Its title. */
  title: string
  /** Its artist, as asked for. */
  artist: string
  /** Its album, when one was named. */
  album?: string
  /** Its ISRC, when one was named: the surest way to find the one recording. */
  isrc?: string
  /** Its MusicBrainz recording id, when one was named. */
  musicBrainzId?: string
}

/** What `onAcquireFailed` is told: a song was looked for and could not be brought in. */
export interface AcquireFailedEvent {
  /** The member who asked for it, when one did and they had said yes to
   * the extension's `listening.read`; left out otherwise. */
  userId?: string
  /** The last source that was asked, when one was. */
  source?: string
  /** When, as an ISO 8601 time. */
  at: string
}

/** What `onUserChange` is told: a member joined the server, changed the name they show, or left. */
export interface UserChangeEvent {
  /** What happened to the member. */
  change: 'joined' | 'updated' | 'left'
  /** When, as an ISO 8601 time. */
  at: string
}

/** A Jam: members listening together. */
export interface Jam {
  /** The Jam's id. */
  id: string
  /** The members in it now (for one that ended, those in it last) who had
   * said yes to the extension's `listening.read`. */
  memberIds: string[]
  /** How many more are in it: members who have not said yes, counted and
   * never named. */
  others: number
}

/** What `onJamChange` is told: a Jam started, a member joined or left it, or it ended. */
export interface JamChangeEvent {
  /** What happened. */
  change: 'started' | 'joined' | 'left' | 'ended'
  /** The member who joined or left, or who started it, when they had said
   * yes to the extension's `listening.read`; left out otherwise. */
  userId?: string
  /** When, as an ISO 8601 time. */
  at: string
}

/** What a lifecycle hook is told: the extension's version now. */
export interface LifecycleEvent {
  /** The extension's version. */
  version: string
  /** When, as an ISO 8601 time. */
  at: string
}

/** What `onUpdate` is told: the version now, and the one before it. */
export interface UpdateEvent {
  /** The extension's version now. */
  version: string
  /** The version it was updated from. */
  previousVersion: string
  /** When, as an ISO 8601 time. */
  at: string
}

/** A finished scan of the library. */
export interface ScanSummary {
  /** ISO 8601 times. */
  startedAt: string
  /** When the scan finished, as an ISO 8601 time. */
  finishedAt: string
  /** How many songs the scan added, changed and removed. */
  added: number
  /** How many songs changed. */
  changed: number
  /** How many songs left the library. */
  removed: number
}

/** This device's player at one moment. */
export interface PlayerState {
  /** The song in the player; null when it holds none. */
  song: Song | null
  /** Whether it is playing now. */
  playing: boolean
  /** Where it is in the song, in seconds from its start. */
  positionS: number
  /** The song's length, in seconds. */
  durationS: number
  /** From 0 to 1. */
  volume: number
  /** Whether the queue plays shuffled (Smart Shuffle too); left out by an
   * app older than API 0.1.14. */
  shuffle?: boolean
  /** What plays again when the queue or the song ends; left out by an app
   * older than API 0.1.14. */
  repeat?: RepeatMode
}

/** What plays again: nothing, the whole queue, or the one song. */
export type RepeatMode = 'off' | 'all' | 'one'

/** What `onPlaybackState` is told beside a play and a pause: the person
 * wants the song playing and its audio is still loading or has stalled
 * (`waiting`); a song played to its end (`ended`); a song could not be
 * played (`failed`). */
export type PlaybackState = 'waiting' | 'ended' | 'failed'

/** The line of a song's synced lyrics being sung. */
export interface SungLine {
  /** Its place among the song's lines, from 0: the lines `library.getLyrics` answers. */
  index: number
  /** Its words. */
  text: string
  /** Where in the song it starts, in seconds. */
  startS: number
}

/** The page of Songstress the app shows: something of the library by its
 * kind and id, one of this extension's own pages, or one of the app's own
 * screens. Never what a person typed, and never another extension's page
 * (that one is `{ screen: 'other' }`). */
export type Place =
  | { library: LibraryType | 'genre'; id: string }
  | { page: string }
  | { screen: 'home' | 'search' | 'library' | 'playlists' | 'stats' | 'nowPlaying' | 'settings' | 'other' }

/** How the app looks: dark or light, and the theme that is on. */
export interface Look {
  /** Dark or light. */
  scheme: 'dark' | 'light'
  /** The theme's id: Songstress's own, or an extension's. */
  theme: string
}

/** This device's queue. */
export interface QueueState {
  /** The songs, in the order they play (the shuffled order when shuffle is on). */
  songs: Song[]
  /** Where the current song is in `songs`; -1 when the player holds none. */
  index: number
}

/** The hooks both entries have, as code that runs on either side may use
 * them. Each entry's own hooks say more about the moment. */
export interface SharedHooks {
  /** A song started playing.
   * @param listener - Called each time, with what happened.
   * @example
   * ```ts
   * import { songstress } from 'songstress'
   *
   * songstress.hooks.onPlay(async (song) => {
   *   await songstress.storage.set('last-played', song.id)
   * })
   * ```
   */
  onPlay(listener: (song: Song) => Awaitable<void>): Disposable
  /** A member marked a song, an album or an artist as a favourite, or took
   * the mark away: on the server any member who said yes, in an app the
   * member signed in, there.
   * @param listener - Called with what was marked and the mark.
   * @example
   * ```ts
   * import { songstress } from 'songstress'
   *
   * songstress.hooks.onFavorite(async (item, event) => {
   *   if (item.type === 'song' && event.favorite) await songstress.storage.set('last-liked', item.song.id)
   * })
   * ```
   */
  onFavorite(listener: (item: MarkedItem, event: FavoriteEvent) => Awaitable<void>): Disposable
}

/** The hooks of the server entry. They see every app of every member who
 * granted the extension their listening, phones included. A listener that
 * throws, or whose promise rejects, has heard the event: it is not told
 * again. Keep what could not be sent in `storage`, and send it with the next
 * event. */
export interface ServerHooks extends SharedHooks {
  /** A member started a song: their app reported it, about a second in, once
   * for each song. Live only: a play that starts offline, or on a locked
   * Android phone, may arrive late or never. For "what was played", use
   * onScrobble. Permission `listening.read`.
   * @param listener - Called each time, with what happened.
   * @example
   * ```ts
   * import { songstress } from 'songstress/server'
   *
   * songstress.hooks.onPlay(async (_song, play) => {
   *   const key = `day:${play.startedAt.slice(0, 10)}`
   *   const plays = (await songstress.storage.get<number>(key, { userId: play.userId })) ?? 0
   *   await songstress.storage.set(key, plays + 1, { userId: play.userId })
   * })
   * ```
   */
  onPlay(listener: (song: Song, play: PlayEvent) => Awaitable<void>): Disposable
  /** A play counted: half the song or four minutes of it was heard. Reliable:
   * a play made offline waits on the device and arrives later, with the time
   * it really happened. Permission `listening.read`.
   * @param listener - Called each time, with what happened.
   * @example
   * ```ts
   * import { songstress } from 'songstress/server'
   *
   * songstress.hooks.onScrobble(async (song, play) => {
   *   const token = await songstress.secrets.get('token', { userId: play.userId })
   *   if (!token) return // this member has not signed in
   *   await songstress.net.fetch('https://api.example.com/scrobbles', {
   *     method: 'POST',
   *     headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
   *     body: JSON.stringify({ artist: song.artist, title: song.title, playedAt: play.playedAt }),
   *   })
   * })
   * ```
   */
  onScrobble(listener: (song: Song, play: ScrobbleEvent) => Awaitable<void>): Disposable
  /** A member marked a song, an album or an artist as a favourite, or took
   * the mark away. Permission `listening.read`.
   * @param listener - Called each time, with what happened.
   * @example
   * ```ts
   * import { songstress } from 'songstress/server'
   *
   * songstress.hooks.onFavorite((item, event) => {
   *   if (item.type === 'song' && event.favorite) console.log(`${event.userId} loves ${item.song.title}`)
   * })
   * ```
   */
  onFavorite(listener: (item: Favorite, event: FavoriteEvent) => Awaitable<void>): Disposable
  /** A public playlist was created, changed or deleted. Permission
   * `library.read`. Gathered for two seconds, then kept; the first change
   * after a stop without warning says `overflow`.
   * @param listener - Called each time, with what happened.
   * @example
   * ```ts
   * import { songstress } from 'songstress/server'
   *
   * songstress.hooks.onPlaylistChange(async (playlist, event) => {
   *   if (event.change === 'deleted') await songstress.storage.delete(`mirror:${playlist.id}`)
   * })
   * ```
   */
  onPlaylistChange(listener: (playlist: Playlist, event: PlaylistChangeEvent) => Awaitable<void>): Disposable
  /** Songs came into the library, changed or left it. Permission
   * `library.read`. Gathered from the tracks a scan writes and told once
   * the library's index serves them; a call that says `overflow` means
   * changes were lost: read the library again.
   * @param listener - Called each time, with what happened.
   * @example
   * ```ts
   * import { songstress } from 'songstress/server'
   *
   * songstress.hooks.onLibraryChange(async (change) => {
   *   if (change.overflow) console.log('changes were lost: reading the library again')
   *   for (const id of change.added) {
   *     const song = await songstress.library.getSong(id)
   *     if (song) console.log(`new in the library: ${song.artist} - ${song.title}`)
   *   }
   * })
   * ```
   */
  onLibraryChange(listener: (change: LibraryChange) => Awaitable<void>): Disposable
  /** A scan of the library finished. Permission `library.read`.
   * @param listener - Called each time, with what happened.
   * @example
   * ```ts
   * import { songstress } from 'songstress/server'
   *
   * songstress.hooks.onScanComplete((scan) => {
   *   console.log(`scanned by ${scan.finishedAt}: ${scan.added} added, ${scan.changed} changed, ${scan.removed} removed`)
   * })
   * ```
   */
  onScanComplete(listener: (scan: ScanSummary) => Awaitable<void>): Disposable
  /** A member gave a song, an album or an artist stars, or took them away.
   * Only a rating that changed. Permission `listening.read`, and each
   * member's own yes.
   * @param listener - Called each time, with what happened.
   * @example
   * ```ts
   * import { songstress } from 'songstress/server'
   *
   * songstress.hooks.onRating(async (item, event) => {
   *   if (item.type !== 'song') return
   *   const rated = { songId: item.song.id, stars: event.rating }
   *   await songstress.storage.set('last-rated', rated, { userId: event.userId })
   * })
   * ```
   */
  onRating(listener: (item: MarkedItem, event: RatingEvent) => Awaitable<void>): Disposable
  /** A song came into the library through acquisition: a search's Acquire,
   * a followed artist, a playlist's sync. Permission `library.read`; the
   * member who asked is named, by id, only when they said yes to the
   * extension's `listening.read`.
   * @param listener - Called each time, with what happened.
   * @example
   * ```ts
   * import { songstress } from 'songstress/server'
   *
   * songstress.hooks.onAcquired((song, event) => {
   *   console.log(`new: ${song.artist} - ${song.title}${event.source ? ` (from ${event.source})` : ''}`)
   * })
   * ```
   */
  onAcquired(listener: (song: Song, event: AcquiredEvent) => Awaitable<void>): Disposable
  /** A song was looked for and could not be brought in. Permission
   * `library.read`; what was wanted is told, and the member who asked is
   * named, by id, only when they said yes to the extension's
   * `listening.read`.
   * @param listener - Called each time, with what happened.
   * @example
   * ```ts
   * import { songstress } from 'songstress/server'
   *
   * songstress.hooks.onAcquireFailed(async (wanted) => {
   *   const missing = (await songstress.storage.get<string[]>('missing')) ?? []
   *   await songstress.storage.set('missing', [...missing, `${wanted.artist} - ${wanted.title}`].slice(-100))
   * })
   * ```
   */
  onAcquireFailed(listener: (wanted: WantedSong, event: AcquireFailedEvent) => Awaitable<void>): Disposable
  /** A member joined the server, changed the name they show, or left it.
   * Permission `users.read`.
   * @param listener - Called each time, with what happened.
   * @example
   * ```ts
   * import { songstress } from 'songstress/server'
   *
   * songstress.hooks.onUserChange(async (user, event) => {
   *   if (event.change === 'left') await songstress.storage.delete('welcome', { userId: user.id })
   * })
   * ```
   */
  onUserChange(listener: (user: User, event: UserChangeEvent) => Awaitable<void>): Disposable
  /** A Jam started, a member joined or left it, or it ended. Permission
   * `users.read`; its members are named, by id, only when they said yes to
   * the extension's `listening.read`, and the others counted.
   * @param listener - Called each time, with what happened.
   * @example
   * ```ts
   * import { songstress } from 'songstress/server'
   *
   * songstress.hooks.onJamChange((jam, event) => {
   *   console.log(`Jam ${jam.id}: ${event.change}, ${jam.memberIds.length + jam.others} listening`)
   * })
   * ```
   */
  onJamChange(listener: (jam: Jam, event: JamChangeEvent) => Awaitable<void>): Disposable
  /** The extension was installed on this server: told once, when its code
   * first runs. No permission.
   * @param listener - Called once, with the version installed.
   * @example
   * ```ts
   * import { songstress } from 'songstress/server'
   *
   * songstress.hooks.onInstall(async (event) => {
   *   await songstress.storage.set('installed', event.version)
   * })
   * ```
   */
  onInstall(listener: (event: LifecycleEvent) => Awaitable<void>): Disposable
  /** The extension was updated: told once, when the new version's code first
   * runs, with the version before. No permission.
   * @param listener - Called once for each update.
   * @example
   * ```ts
   * import { songstress } from 'songstress/server'
   *
   * songstress.hooks.onUpdate(async (event) => {
   *   if (event.previousVersion.startsWith('1.')) await songstress.storage.delete('old-cache')
   * })
   * ```
   */
  onUpdate(listener: (event: UpdateEvent) => Awaitable<void>): Disposable
  /** An admin switched the extension on: told once each time, when its code
   * runs. No permission.
   * @param listener - Called each time it is switched on.
   * @example
   * ```ts
   * import { songstress } from 'songstress/server'
   *
   * songstress.hooks.onEnable(() => {
   *   console.log('switched on')
   * })
   * ```
   */
  onEnable(listener: (event: LifecycleEvent) => Awaitable<void>): Disposable
  /** An admin is switching the extension off: told before its code stops,
   * which waits ten seconds at most for the listener. No permission.
   * @param listener - Called before the code stops.
   * @example
   * ```ts
   * import { songstress } from 'songstress/server'
   *
   * songstress.hooks.onDisable(async () => {
   *   await songstress.storage.set('paused', true)
   * })
   * ```
   */
  onDisable(listener: (event: LifecycleEvent) => Awaitable<void>): Disposable
  /** An admin is removing the extension: told before its code stops and its
   * store goes, ten seconds at most for the listener, so it can tell a
   * service it no longer needs. No permission.
   * @param listener - Called before the extension goes.
   * @example
   * ```ts
   * import { songstress } from 'songstress/server'
   *
   * songstress.hooks.onUninstall(async () => {
   *   const token = await songstress.secrets.get('token')
   *   if (token) await songstress.net.fetch('https://api.example.com/revoke', { method: 'POST', headers: { authorization: `Bearer ${token}` } })
   * })
   * ```
   */
  onUninstall(listener: (event: LifecycleEvent) => Awaitable<void>): Disposable
}

/** The hooks of the client entry. They follow the player of the one device
 * the code runs on, and the app around it, live, while its app is open and in
 * front: client code is stopped in the background and told the current state
 * when it comes back. They observe: none blocks, delays or refuses anything,
 * and the app holds each to a rate (a burst is told as its newest value).
 * All need the permission `listening.read` but `onVolumeChange`, `onMessage`,
 * `onAppearanceChange`, `onVisibilityChange` and `onConnectionChange`. */
export interface ClientHooks extends SharedHooks {
  /** Playback started or went on after a pause.
   * @param listener - Called each time, with what happened.
   * @example
   * ```ts
   * import { songstress } from 'songstress/client'
   *
   * songstress.hooks.onPlay((song, state) => {
   *   console.log(`playing ${song.title} from ${Math.round(state.positionS)} s`)
   * })
   * ```
   */
  onPlay(listener: (song: Song, state: PlayerState) => Awaitable<void>): Disposable
  /** Playback paused.
   * @param listener - Called each time, with what happened.
   * @example
   * ```ts
   * import { songstress } from 'songstress/client'
   *
   * songstress.hooks.onPause(async (song, state) => {
   *   await songstress.storage.set('paused-at', { songId: song.id, positionS: state.positionS })
   * })
   * ```
   */
  onPause(listener: (song: Song, state: PlayerState) => Awaitable<void>): Disposable
  /** Another song became the current one; null when the player emptied.
   * @param listener - Called each time, with what happened.
   * @example
   * ```ts
   * import { songstress } from 'songstress/client'
   *
   * songstress.hooks.onTrackChange(async (song) => {
   *   if (song) await songstress.ui.refresh({ panel: 'song-facts' })
   * })
   * ```
   */
  onTrackChange(listener: (song: Song | null, state: PlayerState) => Awaitable<void>): Disposable
  /** The listener moved to another place in the song.
   * @param listener - Called each time, with what happened.
   * @example
   * ```ts
   * import { songstress } from 'songstress/client'
   *
   * songstress.hooks.onSeek((positionS, state) => {
   *   console.log(`moved to ${Math.round(positionS)} of ${Math.round(state.durationS)} s`)
   * })
   * ```
   */
  onSeek(listener: (positionS: number, state: PlayerState) => Awaitable<void>): Disposable
  /** The volume changed; from 0 to 1. No permission.
   * @param listener - Called each time, with what happened.
   * @example
   * ```ts
   * import { songstress } from 'songstress/client'
   *
   * songstress.hooks.onVolumeChange(async (volume) => {
   *   await songstress.storage.set('volume', volume)
   * })
   * ```
   */
  onVolumeChange(listener: (volume: number) => Awaitable<void>): Disposable
  /** Songs were added to the queue, removed from it or moved.
   * @param listener - Called each time, with what happened.
   * @example
   * ```ts
   * import { songstress } from 'songstress/client'
   *
   * songstress.hooks.onQueueChange((queue) => {
   *   console.log(`${queue.songs.length - queue.index - 1} songs to come`)
   * })
   * ```
   */
  onQueueChange(listener: (queue: QueueState) => Awaitable<void>): Disposable
  /** Playback moved on: at most once a second, and only while a song plays.
   * @param listener - Called each time, with what happened.
   * @example
   * ```ts
   * import { songstress } from 'songstress/client'
   *
   * let heard = ''
   * songstress.hooks.onProgress(async (positionS, state) => {
   *   // Half of a song counts as heard, and is kept once.
   *   if (!state.song || state.song.id === heard || positionS < state.durationS / 2) return
   *   heard = state.song.id
   *   await songstress.storage.set('last-heard', heard)
   * })
   * ```
   */
  onProgress(listener: (positionS: number, state: PlayerState) => Awaitable<void>): Disposable
  /** The extension's own server code sent this member's apps a message
   * (`ui.post`), while the app is open and runs the client code: a
   * best-effort signal that something happened, which an app that was closed
   * or starting never hears. State goes in `useStored` or a
   * `createStoredStore`, never in a message. No permission.
   * @param listener - Called with the message, as JSON.
   * @example
   * ```ts
   * import { songstress } from 'songstress/client'
   *
   * songstress.hooks.onMessage(async (message) => {
   *   if (typeof message === 'object' && message && 'synced' in message) await songstress.ui.refresh({ panel: 'sync-state' })
   * })
   * ```
   */
  onMessage(listener: (message: JsonValue) => Awaitable<void>): Disposable
  /** Playback is waiting for its audio, a song played to its end, or one
   * could not be played; at most four times a second.
   * @param listener - Called with what happened and the song it happened to.
   * @example
   * ```ts
   * import { songstress } from 'songstress/client'
   *
   * songstress.hooks.onPlaybackState(async (state) => {
   *   await songstress.ui.context.set('loading', state === 'waiting')
   * })
   * ```
   */
  onPlaybackState(listener: (state: PlaybackState, song: Song | null) => Awaitable<void>): Disposable
  /** Shuffle was turned on or off; at most four times a second.
   * @param listener - Called with whether the queue plays shuffled now.
   * @example
   * ```ts
   * import { songstress } from 'songstress/client'
   *
   * songstress.hooks.onShuffleChange(async (shuffle) => {
   *   await songstress.ui.refresh({ panel: 'up-next' })
   *   console.log(shuffle ? 'shuffled' : 'in order')
   * })
   * ```
   */
  onShuffleChange(listener: (shuffle: boolean) => Awaitable<void>): Disposable
  /** What plays again changed; at most four times a second.
   * @param listener - Called with the repeat mode now.
   * @example
   * ```ts
   * import { songstress } from 'songstress/client'
   *
   * songstress.hooks.onRepeatChange((repeat) => {
   *   console.log(repeat === 'one' ? 'this song again and again' : `repeat ${repeat}`)
   * })
   * ```
   */
  onRepeatChange(listener: (repeat: RepeatMode) => Awaitable<void>): Disposable
  /** The line of the synced lyrics being sung changed: null between lines,
   * and for a song without synced lyrics. Whether or not the lyrics are on
   * screen; at most four times a second.
   * @param listener - Called with the line and the song it is from.
   * @example
   * ```ts
   * import { songstress } from 'songstress/client'
   *
   * songstress.hooks.onLyricsLine(async (line) => {
   *   await songstress.ui.status.set('line', line ? { text: line.text.slice(0, 24) } : null)
   * })
   * ```
   */
  onLyricsLine(listener: (line: SungLine | null, song: Song) => Awaitable<void>): Disposable
  /** The app shows another page of Songstress: by kind and id, never what a
   * person typed, never another extension's page; at most twice a second.
   * @param listener - Called with the page shown now.
   * @example
   * ```ts
   * import { songstress } from 'songstress/client'
   *
   * songstress.hooks.onNavigate(async (place) => {
   *   await songstress.ui.context.set('onAlbum', 'library' in place && place.library === 'album')
   * })
   * ```
   */
  onNavigate(listener: (place: Place) => Awaitable<void>): Disposable
  /** The app turned dark or light, or another theme came on. No permission.
   * @param listener - Called with how the app looks now.
   * @example
   * ```ts
   * import { songstress } from 'songstress/client'
   *
   * songstress.hooks.onAppearanceChange((look) => {
   *   console.log(`${look.theme}, ${look.scheme}`)
   * })
   * ```
   */
  onAppearanceChange(listener: (look: Look) => Awaitable<void>): Disposable
  /** The app came to the front, or went behind (on a phone, the code stops
   * soon after). Going behind is best effort: the app gives the listener at
   * most 250 ms before it stops the code, so work there that takes longer may
   * never finish. No permission.
   * @param listener - Called with whether the app is in front now.
   * @example
   * ```ts
   * import { songstress } from 'songstress/client'
   *
   * songstress.hooks.onVisibilityChange(async (visible) => {
   *   if (visible) await songstress.ui.refresh({ panel: 'song-facts' })
   * })
   * ```
   */
  onVisibilityChange(listener: (visible: boolean) => Awaitable<void>): Disposable
  /** This device lost its server, or found it again; at most once a second.
   * No permission.
   * @param listener - Called with whether the server answers now.
   * @example
   * ```ts
   * import { songstress } from 'songstress/client'
   *
   * songstress.hooks.onConnectionChange(async (online) => {
   *   await songstress.ui.context.set('offline', !online)
   * })
   * ```
   */
  onConnectionChange(listener: (online: boolean) => Awaitable<void>): Disposable
  /** The member marked a song, an album or an artist as a favourite in this
   * app, or took the mark away; at most ten times a second.
   * @param listener - Called with what was marked and the mark.
   * @example
   * ```ts
   * import { songstress } from 'songstress/client'
   *
   * songstress.hooks.onFavorite((item, event) => {
   *   if (item.type === 'song' && event.favorite) console.log(`hearted ${item.song.title}`)
   * })
   * ```
   */
  onFavorite(listener: (item: MarkedItem, event: FavoriteEvent) => Awaitable<void>): Disposable
}
