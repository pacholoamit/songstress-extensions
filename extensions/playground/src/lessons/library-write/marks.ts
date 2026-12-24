// #region example
import { songstress } from 'songstress/server'

// Shown, never run here: Playground leaves your marks alone. A favourite
// and a rating are told to every other extension's onFavorite and onRating,
// which may carry them beyond Songstress, so a mark taken back later is not
// undone everywhere.
export async function heartAndRate(songId: string, userId: string) {
  const song = { type: 'song' as const, id: songId }
  // As the heart in the app does: 1 to 200 marks at once.
  await songstress.library.setFavorite([song], true, { userId })
  // 1 to 5 stars, or 0 to clear the rating.
  await songstress.library.setRating(song, 5, { userId })
}
// #endregion
