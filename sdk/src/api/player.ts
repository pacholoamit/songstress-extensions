// This device's player, for code that runs in an app. Everything here is a
// request, carried out as a tap on the app's own controls would be: when a
// jam is playing, the jam decides. Playing, pausing, skipping and seeking
// what plays on this device need no press (a sleep timer pauses, a remote
// skips); replacing or reordering what plays needs a person's press in the
// last five seconds; in a Jam, or while the app follows another device,
// every ask needs one. Five changes a second at most (the volume twenty).
// SPEC.md section 9, "The player is asked, not commanded".

import type { PlayerState, QueueState, RepeatMode } from './hooks'

/** The player of the device the code runs on. Client entry. Reading needs
 * the permission `listening.read`; the rest needs `player.control`, which from
 * API 0.1.18 the member signed in grants for themselves, once the admin
 * allowed it: without their yes a call rejects with `permission-denied`, and
 * `host.permissions()` says `ask-member`. */
export interface Player {
  /** What the player is doing now: the song, where it is in it, whether it plays.
   * `not-available` while the member listens privately (API 0.1.14); 64 at
   * once, then ten a second, together with `queue.get`.
   * @example
   * ```ts
   * import { songstress } from 'songstress/client'
   *
   * const state = await songstress.player.getState()
   * if (state.song) console.log(`${state.playing ? 'playing' : 'paused'}: ${state.song.title}`)
   * ```
   */
  getState(): Promise<PlayerState>
  /** Goes on playing after a pause.
   * @example
   * ```ts
   * import { songstress } from 'songstress/client'
   *
   * songstress.commands.register('resume', async () => {
   *   await songstress.player.play()
   * })
   * ```
   */
  play(): Promise<void>
  /** Pauses what is playing.
   * @example
   * ```ts
   * import { songstress } from 'songstress/client'
   *
   * songstress.commands.register('pause', async () => {
   *   await songstress.player.pause()
   * })
   * ```
   */
  pause(): Promise<void>
  /** Skips to the next song in the queue.
   * @example
   * ```ts
   * import { songstress } from 'songstress/client'
   *
   * songstress.commands.register('skip', async () => {
   *   await songstress.player.next()
   * })
   * ```
   */
  next(): Promise<void>
  /** Goes back to the song before, as the app's own Previous does.
   * @example
   * ```ts
   * import { songstress } from 'songstress/client'
   *
   * songstress.commands.register('back', async () => {
   *   await songstress.player.previous()
   * })
   * ```
   */
  previous(): Promise<void>
  /** Moves to a place in the current song, in seconds from its start.
   * @param positionS - Where to go, in seconds from the song's start.
   * @example
   * ```ts
   * import { songstress } from 'songstress/client'
   *
   * // Back ten seconds.
   * const { positionS } = await songstress.player.getState()
   * await songstress.player.seek(Math.max(0, positionS - 10))
   * ```
   */
  seek(positionS: number): Promise<void>
  /** Sets the volume, from 0 to 1, as the app's slider does; at most twenty
   * times a second (a fade). Permission `player.control`.
   * @param volume - From 0 (silent) to 1.
   * @example
   * ```ts
   * import { songstress } from 'songstress/client'
   *
   * // Down to nothing over three seconds, then pause.
   * const { volume } = await songstress.player.getState()
   * for (let step = 1; step <= 30; step++) {
   *   await songstress.player.setVolume(volume * (1 - step / 30))
   *   await new Promise((done) => setTimeout(done, 100))
   * }
   * await songstress.player.pause()
   * ```
   */
  setVolume(volume: number): Promise<void>
  /** Turns shuffle on or off, as the app's button does; on keeps Smart
   * Shuffle when it is on. What is playing goes on playing. Permission
   * `player.control`.
   * @param on - Whether the queue plays shuffled.
   * @example
   * ```ts
   * import { songstress } from 'songstress/client'
   *
   * const { shuffle } = await songstress.player.getState()
   * await songstress.player.setShuffle(!shuffle)
   * ```
   */
  setShuffle(on: boolean): Promise<void>
  /** Sets what plays again, as the app's button does. Permission
   * `player.control`.
   * @param mode - Nothing, the whole queue, or the one song.
   * @example
   * ```ts
   * import { songstress } from 'songstress/client'
   *
   * await songstress.player.setRepeat('one')
   * ```
   */
  setRepeat(mode: RepeatMode): Promise<void>
  /** Plays library songs now, in place of the queue, as a tap on a song
   * does: right after a person pressed something of the extension's in this
   * app (in the last five seconds; one press covers one `playSongs`), or
   * when the queue holds no song. Never over a paused song nor a queue
   * played to its end, which are still the person's: it answers
   * `not-available` and nothing changes. To start music after the queue
   * ended, `queue.add(ids)` then `player.next()`; to play them next,
   * `queue.add(ids, { next: true })`. Permission `player.control`.
   * @param songIds - The library ids of the songs, in order; 1 to 500.
   * @param options - Which of them to start with (`startIndex`, 0 when left out).
   * @example
   * ```ts
   * import { songstress } from 'songstress/client'
   *
   * songstress.commands.register('play-mix', async () => {
   *   // Run from a menu or a button: a person pressed for it.
   *   await songstress.player.playSongs(['s1', 's2', 's3'])
   * })
   * ```
   */
  playSongs(songIds: string[], options?: { startIndex?: number }): Promise<void>
}

/** The queue of the device the code runs on. Client entry. */
export interface Queue {
  /** The queue, in the order it plays. Permission `listening.read`;
   * `not-available` while the member listens privately (API 0.1.14); 64 at
   * once, then ten a second, together with `player.getState`.
   * @example
   * ```ts
   * import { songstress } from 'songstress/client'
   *
   * const queue = await songstress.queue.get()
   * console.log(queue.songs[queue.index + 1]?.title ?? 'nothing next')
   * ```
   */
  get(): Promise<QueueState>
  /** Adds library songs to the queue: at its end, or right after the current
   * song with `next`. What is playing is never touched. With no press of a
   * person's, 500 songs a minute (right after one, an add spends one of its
   * ten asks); never past 2,000 songs still to come (`limit-exceeded`).
   * Permission `player.control`.
   * @param songIds - The library ids of the songs, in order.
   * @param options - With `next: true`, right after the current song instead of at the end.
   * @example
   * ```ts
   * import { songstress } from 'songstress/client'
   *
   * // Two songs, to play after this one.
   * await songstress.queue.add(['s1', 's2'], { next: true })
   * ```
   */
  add(songIds: string[], options?: { next?: boolean }): Promise<void>
  /** Takes one song that is still to come out of the queue, right after a
   * person pressed something of the extension's (one press covers ten such
   * changes); else `not-available`. The song playing is never taken: its
   * place, one that is out of the queue, or a `songId` that is not the song
   * at that place is `invalid`. Permission `player.control`.
   * @param index - Its place in `QueueState.songs` (the order the queue plays), after the current one.
   * @param songId - The song expected there, so a queue changed meanwhile is refused, not cut wrong.
   * @example
   * ```ts
   * import { songstress } from 'songstress/client'
   *
   * // A button of the extension's: the next song out, when it runs past ten minutes.
   * songstress.commands.register('skip-long', async () => {
   *   const queue = await songstress.queue.get()
   *   const next = queue.songs[queue.index + 1]
   *   if (next && (next.durationS ?? 0) > 600) await songstress.queue.remove(queue.index + 1, next.id)
   * })
   * ```
   */
  remove(index: number, songId: string): Promise<void>
  /** Moves one song that is still to come to another place after the one
   * playing, the others closing up behind it, right after a person pressed
   * something of the extension's. Refused as `remove` is. Permission
   * `player.control`.
   * @param from - Its place in `QueueState.songs` now.
   * @param to - The place it ends at.
   * @param songId - The song expected at `from`.
   * @example
   * ```ts
   * import { songstress } from 'songstress/client'
   *
   * // A button of the extension's: the last song of the queue, next.
   * songstress.commands.register('last-next', async () => {
   *   const queue = await songstress.queue.get()
   *   const last = queue.songs.length - 1
   *   if (last > queue.index + 1) await songstress.queue.move(last, queue.index + 1, queue.songs[last]!.id)
   * })
   * ```
   */
  move(from: number, to: number, songId: string): Promise<void>
  /** Takes every song after the one playing out of the queue, right after a
   * person pressed something of the extension's; the song playing goes on
   * to its end. Permission `player.control`.
   * @example
   * ```ts
   * import { songstress } from 'songstress/client'
   *
   * songstress.commands.register('last-song', async () => {
   *   await songstress.queue.clear()
   * })
   * ```
   */
  clear(): Promise<void>
}
