// #region example
import { songstress, type WantedSong } from 'songstress/server'

// Shown, never run here: it brings music onto your server. A button of the
// extension's own page runs it, as a person's "Find it for me".
export async function findItForMe(song: WantedSong, userId: string) {
  // In the member's name and on their daily limit, as their own Acquire.
  // 1 to 50 songs a call; and in one member's name two asks a minute and
  // 100 songs a day, whatever their own limit: past it, limit-exceeded.
  const ask = await songstress.library.acquire([song], { userId })
  // Activity shows the job as theirs; onAcquired or onAcquireFailed tells
  // how it went.
  return ask.jobId
}
// #endregion
