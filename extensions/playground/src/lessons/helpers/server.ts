// #region example
import {
  bestMatch, foldText, matchScore, songstress,
} from 'songstress/server'

// What the page sends: two titles, one artist.
interface Pair {
  wanted: string
  offered: string
  artist: string
}

// Helpers run in your extension and need no permission of their own.
songstress.commands.register<Pair>('helpers-score', (input) => {
  const wanted = { title: input.wanted, artist: input.artist }
  const offered = { title: input.offered, artist: input.artist }
  // 0 to 100: the title counts 50, the artist 30, a length or album 20.
  const score = matchScore(wanted, offered)
  // The best of the candidates when it scores 65 or more; else null.
  const best = bestMatch(wanted, [offered], (song) => song)
  // Names are compared as foldText folds them.
  const folded = [foldText(input.wanted), foldText(input.offered)]
  return { value: { score, kept: best !== null, folded } }
})
// #endregion
