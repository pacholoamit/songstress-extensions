// #region example
import { songstress, type TopPeriod } from 'songstress/client'

// Each reads the member signed in, and only with their own yes: the past
// (`history`, `top`) with listening.history, the moment (`now`) with
// listening.read. A play while they listen privately is in none of them.

// Their five artists played most in the period, with plays and minutes.
export const topArtists = (period: TopPeriod) =>
  songstress.listening.top('artist', { period, limit: 5 })

// Their plays, newest first; `next` is the `before` of the page after.
export const recentPlays = (before?: string) =>
  songstress.listening.history({ before, limit: 5 })

// What they play now, and where; null while nothing plays, or while they
// listen privately.
export const playingNow = () => songstress.listening.now()
// #endregion
