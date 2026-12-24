// Where the practice scrobble source keeps the plays it was told of, in the
// member's part of the store: its server code writes it, the page reads it.

/** The key, under the lesson's own, so Do it again and Reset forget it. */
export const HEARD = 'lesson/provider-scrobble/heard'

/** A play as the page lists it. */
export interface Heard {
  readonly title: string
  readonly artist: string
}
