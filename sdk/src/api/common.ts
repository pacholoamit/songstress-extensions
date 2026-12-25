// The few shapes every part of the extension API shares.

/** Something that can be taken back: a listener, a handler, a provider.
 * `dispose()` removes it; calling it again does nothing. Everything an
 * extension registers is removed for it when the extension is stopped. An id
 * is one handler's at a time: a second `register` of the same kind under it
 * takes the first's place, whose `dispose()` then takes nothing away, and the
 * extension's log says so (before API 0.1.18 a server refused it). A hook
 * takes every listener. */
export interface Disposable {
  /** Takes the listener or handler away.
   * @example
   * ```ts
   * import { songstress } from 'songstress/server'
   *
   * const listening = songstress.hooks.onPlay((song) => console.log(song.title))
   *
   * // Later, when the extension no longer cares:
   * listening.dispose()
   * ```
   */
  dispose(): void
}

/** What crosses between an extension and Songstress: JSON, and nothing else.
 * No function, no date object, no binary value survives the crossing.
 *
 * What Songstress hands to an extension is typed as this. What an extension
 * hands to Songstress (a value to store, a route's answer, a command's input)
 * is typed `unknown`, because TypeScript cannot tell that an interface of
 * yours is JSON: it must be all the same, and a value that is not is refused
 * with the code "invalid". */
export type JsonValue = string | number | boolean | null | JsonValue[] | { [key: string]: JsonValue }

/** A value, or a promise of it: a handler may answer either way. */
export type Awaitable<Value> = Value | Promise<Value>

/** Why a call to the API failed.
 * - `no-host`: the code is not running inside Songstress (a test with no mock host)
 * - `permission-denied`: the manifest did not ask for it, or nobody granted it
 * - `not-available`: this side, this app or this build cannot do it
 * - `limit-exceeded`: a quota, a size, a rate or a deadline was passed
 * - `invalid`: an argument is wrong, or names something that does not exist
 * - `failed`: anything else; the message says what */
export type SongstressErrorCode =
  | 'no-host'
  | 'permission-denied'
  | 'not-available'
  | 'limit-exceeded'
  | 'invalid'
  | 'failed'

/** The error every call to the API rejects or throws with.
 * @example
 * ```ts
 * import { songstress, type SongstressError } from 'songstress/server'
 *
 * try {
 *   await songstress.storage.set('synced-at', Date.now())
 * } catch (error) {
 *   // The host makes the error, outside your bundle: read its code, not its class.
 *   if ((error as SongstressError).code !== 'permission-denied') throw error
 *   console.warn('the manifest does not ask for storage')
 * }
 * ```
 */
export class SongstressError extends Error {
  override readonly name = 'SongstressError'
  readonly code: SongstressErrorCode

  /** An error with its code.
   * @param code - What went wrong, as a code.
   * @param message - What went wrong, in a sentence.
   */
  constructor(code: SongstressErrorCode, message: string) {
    super(message)
    this.code = code
  }
}
