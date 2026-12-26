// Work on the server: jobs that run by themselves or when started, and
// routes other programs call. Both are declared in the manifest and get
// their handlers here, in the server entry.

import type { Awaitable, Disposable, JsonValue } from './common'

/** One run of a job. */
export interface JobRun {
  /** The run's id, as Activity knows it. */
  runId: string
  /** What `jobs.start` was given; undefined for a start with none, and for
   * a run on the job's own schedule. */
  input?: JsonValue
  /** The member who started it, when one did. */
  userId?: string
  /** Tells Activity how far the run is: `done` of `total`, and a few words.
   * @param done - How much is done.
   * @param total - How much there is, when known.
   * @param note - A few words for Activity.
   * @example
   * ```ts
   * import { songstress } from 'songstress/server'
   *
   * songstress.jobs.register('mark-live', async (run) => {
   *   run.progress(0, 100, 'Starting')
   * })
   * ```
   */
  progress(done: number, total?: number, note?: string): void
  /** Runs the job again once this run ends well, with the same input and for
   * the same member: the next slice of long work, which goes on from where
   * this one kept its place in storage. `after` waits first: a number and
   * `s`, `m` or `h` (`30s`, `10m`), a day at most; at once when left out. A
   * run that throws, or that a person cancels in Activity, is not run again.
   * Called twice in one run, the last call counts.
   * @param after - How long to wait before the next run.
   * @example
   * ```ts
   * import { songstress } from 'songstress/server'
   *
   * // How many songs the library has of each decade, a hundred a run.
   * songstress.jobs.register('count-decades', async (run) => {
   *   const kept = await songstress.storage.get<{ offset: number; songs: Record<string, number> }>('place')
   *   const place = kept ?? { offset: 0, songs: {} }
   *   const { items, total, nextOffset } = await songstress.library.listSongs({ offset: place.offset, limit: 100 })
   *   for (const { year } of items) {
   *     const decade = year ? `${Math.floor(year / 10) * 10}s` : 'no year'
   *     place.songs[decade] = (place.songs[decade] ?? 0) + 1
   *   }
   *   run.progress(place.offset + items.length, total)
   *   if (nextOffset !== undefined) {
   *     await songstress.storage.set('place', { ...place, offset: nextOffset })
   *     run.again()
   *   } else {
   *     await songstress.storage.set('decades', place.songs)
   *     await songstress.storage.delete('place') // the next time starts over
   *   }
   * })
   * ```
   */
  again(after?: string): void
}

/** When and for whom `jobs.start` runs a job. */
export interface JobStartOptions {
  /** Wait first: a number and `s`, `m`, `h` or `d` (`10m`), 366 days at most.
   * Left out, the run waits for its turn alone. */
  after?: string
  /** The member who asked for it: the run is theirs in Activity (their
   * timeline shows it), and `run.userId`. */
  userId?: string
}

/** Does one run. A run has a deadline of the host's: do a slice, keep where
 * you are in storage, and call `run.again()` to go on in the next run.
 * Throwing marks the run as failed, with the error's message. */
export type JobHandler = (run: JobRun) => Awaitable<void>

/** Jobs (the manifest's `contributes.jobs`), each shown in Activity while it
 * runs. Server entry; permission `jobs`. */
export interface Jobs {
  /** Registers the handler of a declared job.
   * @param id - The id the manifest declares it under.
   * @param handler - Does one run.
   * @example
   * ```ts
   * import { songstress } from 'songstress/server'
   *
   * songstress.jobs.register('mark-live', async (run) => {
   *   const { albums } = await songstress.library.search('live', { types: ['album'], limit: 100 })
   *   const live: string[] = []
   *   for (const [done, album] of albums.entries()) {
   *     for (const song of await songstress.library.getAlbumSongs(album.id)) live.push(song.id)
   *     run.progress(done + 1, albums.length, album.name)
   *   }
   *   await songstress.storage.set('live', live)
   * })
   * ```
   */
  register(id: string, handler: JobHandler): Disposable
  /** Queues a run of one of the extension's jobs, with `input` (JSON, 8 KiB
   * at most) for its handler; resolves to the run's id. A start with the
   * same input, for the same member, as a run of the job that waits or runs
   * is that run: its id is the answer, and one that waits runs at the sooner
   * of the two times. Any other start is a run of its own. 500 runs of one
   * extension may wait; past them it is `limit-exceeded`.
   * @param id - The id of one of the extension's jobs.
   * @param input - JSON for the run's handler, as `run.input`.
   * @param options - When to run it (`after`), and for whom (`userId`).
   * @example
   * ```ts
   * import { songstress } from 'songstress/server'
   *
   * songstress.commands.register('mark-live-now', async () => {
   *   const runId = await songstress.jobs.start('mark-live')
   *   return { action: { type: 'toast', message: `Started (${runId})` } }
   * })
   * ```
   */
  start(id: string, input?: unknown, options?: JobStartOptions): Promise<string>
}

/** A request to one of the extension's routes. */
export interface RouteRequest {
  /** The method the route was called with, one the manifest declares for it. */
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  /** The `:name` parts of the route's path. */
  params: Record<string, string>
  /** The query string's values, by name. */
  query: Record<string, string>
  /** The request's JSON body, when it has one. */
  body?: JsonValue
  /** The signed-in member who asked. A route is never open to the world. */
  userId: string
}

/** What a route answers: JSON, and nothing else. */
export interface RouteResponse {
  /** Left out, 200. */
  status?: number
  /** JSON. */
  body?: unknown
}

/** Answers one of the extension's declared routes. Registered with `songstress.routes.register`. */
export type RouteHandler = (request: RouteRequest) => Awaitable<RouteResponse>

/** Routes (the manifest's `contributes.routes`), served under a prefix that
 * belongs to the extension. Server entry; permission `routes`. */
export interface Routes {
  /** Registers the handler of a declared route.
   * @param id - The id the manifest declares it under.
   * @param handler - Answers the route's requests.
   * @example
   * ```ts
   * import { songstress } from 'songstress/server'
   *
   * songstress.routes.register('plays', async (request) => {
   *   const plays = (await songstress.storage.get<number>(`day:${request.query.day}`, { userId: request.userId })) ?? 0
   *   return { status: 200, body: { plays } }
   * })
   * ```
   */
  register(id: string, handler: RouteHandler): Disposable
}
