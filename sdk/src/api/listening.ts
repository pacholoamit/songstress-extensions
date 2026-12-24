// One member's listening, read: what they played before, their top songs,
// artists and albums, and what they are playing at this moment. Each is
// theirs, so each needs their own yes: the past (`history`, `top`) to
// `listening.history`, the moment (`now`) to `listening.read`. On the server
// a call names the member with `{ userId }`; in an app the member is the one
// signed in.

import type { ForUser } from './data'
import type { Song } from './library'

/** One play of a song. */
export interface Play {
  /** The song played. */
  song: Song
  /** When it was played, as an ISO 8601 time. */
  playedAt: string
  /** The app it was played in, when it said. */
  client?: string
}

/** A page of plays, newest first. */
export interface PlayHistory {
  /** The plays, newest first. A song the library no longer holds is left out. */
  plays: Play[]
  /** The `before` of the next page; left out at the end. */
  next?: string
}

/** Which page of plays: those `before` a time (the `next` of the page
 * before), `limit` of them (1 to 100, 50 when left out). */
export interface HistoryOptions {
  /** Only plays before this ISO 8601 time. */
  before?: string
  /** How many, 1 to 100; 50 when left out. */
  limit?: number
}

/** The time a top list counts: the last 7 days, 30 days, year, or all of it. */
export type TopPeriod = 'week' | 'month' | 'year' | 'all'

/** Which top list: its time and length (1 to 50, 10 when left out). */
export interface TopOptions {
  /** The time it counts; `week` when left out. */
  period?: TopPeriod
  /** How many, 1 to 50; 10 when left out. */
  limit?: number
}

/** One place of a top list, as the member's own Stats show it. */
export interface TopItem {
  /** What it is. */
  kind: 'song' | 'artist' | 'album'
  /** Its name: a song's title, an artist's or an album's name. */
  name: string
  /** Its artist, for a song or an album. */
  artist?: string
  /** Its library id: always a song's; an artist's or an album's when the library holds exactly one of that name. */
  id?: string
  /** The song, for a song. */
  song?: Song
  /** How many times it was played in the period. */
  plays: number
  /** How long it was listened to in the period, in minutes. */
  minutes: number
}

/** What a member is playing at this moment, on one of their devices, as the
 * server knows it (what a Jam shows). */
export interface NowListening {
  /** The song. */
  song: Song
  /** Whether it is playing, not paused. */
  playing: boolean
  /** When it started, as an ISO 8601 time. */
  startedAt: string
  /** The device it is on: as the member named it, else its kind ("Mac",
   * "Android", "iPhone or iPad"); never an id. Empty when the server has no
   * record of it. */
  device: string
}

/** The listening of the member signed in, from code that runs in an app. */
export interface ClientListening {
  /** What the member played before, newest first. Permission
   * `listening.history`, and their own yes to it.
   * @param options - Which page.
   * @example
   * ```ts
   * import { songstress } from 'songstress/client'
   *
   * const { plays } = await songstress.listening.history({ limit: 5 })
   * for (const play of plays) console.log(play.playedAt, play.song.title)
   * ```
   */
  history(options?: HistoryOptions): Promise<PlayHistory>
  /** The member's top songs, artists or albums, as their own Stats count
   * them. Permission `listening.history`, and their own yes to it.
   * @param kind - Songs, artists or albums.
   * @param options - The period and how many.
   * @example
   * ```ts
   * import { songstress } from 'songstress/client'
   *
   * const artists = await songstress.listening.top('artist', { period: 'month', limit: 3 })
   * console.log(artists.map((artist) => `${artist.name} (${artist.plays})`).join(', '))
   * ```
   */
  top(kind: TopItem['kind'], options?: TopOptions): Promise<TopItem[]>
  /** What the member is playing at this moment on any of their devices; null
   * when nothing. Permission `listening.read`, and their own yes to it.
   * @example
   * ```ts
   * import { songstress } from 'songstress/client'
   *
   * const now = await songstress.listening.now()
   * console.log(now ? `${now.song.title} on ${now.device}` : 'nothing playing')
   * ```
   */
  now(): Promise<NowListening | null>
}

/** One member's listening, from the server entry: each call names them. */
export interface Listening {
  /** What the member played before, newest first. Permission
   * `listening.history`, and their own yes to it: their whole past, which a
   * yes to `listening.read` alone does not give.
   * @param options - Which page, and the member.
   * @example
   * ```ts
   * import { songstress } from 'songstress/server'
   *
   * declare const userId: string // a member who said yes to listening.history
   *
   * let before: string | undefined
   * do {
   *   const page = await songstress.listening.history({ before, limit: 100, userId })
   *   for (const play of page.plays) console.log(play.song.title)
   *   before = page.next
   * } while (before)
   * ```
   */
  history(options: HistoryOptions & ForUser): Promise<PlayHistory>
  /** The member's top songs, artists or albums, as their own Stats count
   * them. Permission `listening.history`, and their own yes to it.
   * @param kind - Songs, artists or albums.
   * @param options - The period, how many, and the member.
   * @example
   * ```ts
   * import { songstress } from 'songstress/server'
   *
   * declare const userId: string // a member who said yes to listening.history
   *
   * const songs = await songstress.listening.top('song', { period: 'year', limit: 50, userId })
   * const ids = songs.flatMap((item) => (item.id ? [item.id] : []))
   * console.log(`${ids.length} songs of the year`)
   * ```
   */
  top(kind: TopItem['kind'], options: TopOptions & ForUser): Promise<TopItem[]>
  /** What the member is playing at this moment on any of their devices; null
   * when nothing. Permission `listening.read`, and their own yes to it.
   * @param user - The member.
   * @example
   * ```ts
   * import { songstress } from 'songstress/server'
   *
   * songstress.routes.register('now', async (request) => {
   *   const now = await songstress.listening.now({ userId: request.userId })
   *   return { status: 200, body: now ? { title: now.song.title, artist: now.song.artist } : null }
   * })
   * ```
   */
  now(user: ForUser): Promise<NowListening | null>
}
