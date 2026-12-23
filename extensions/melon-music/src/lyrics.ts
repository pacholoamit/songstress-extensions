// A song's words, as Melon's page of it has them: plain lines, without times.

import type { CatalogTrack, LyricsResult, TrackQuery } from 'songstress/server'
import { search, songWithWords } from './catalogue'
import { artistLikeness, plainTitle, sameTitle, type Likeness } from './match'

/** How many songs of a search are opened: one recording is often listed twice. */
const OPENED = 2

/** How far apart, in seconds, two lengths of one recording may be. A name
 * that could not be compared leaves the length to say whose song it is. */
const LENGTH_GAP_S = { same: 5, unknown: 2 }

type Artist = keyof typeof LENGTH_GAP_S

/** A word crossed out ("xxxxxx"): Melon has a clean edit's words so, and
 * none for the song it is an edit of, which is for adults alone. */
const CROSSED_OUT = /\bx{3,}\b/i

/** Whether a song found is as long as the one wanted. Where a length is
 * missing, only the artist's own name can say it is theirs. */
function asLong(wanted: TrackQuery, offered: CatalogTrack, artist: Artist): boolean {
  if (!wanted.durationS || !offered.durationS) return artist === 'same'
  return Math.abs(wanted.durationS - offered.durationS) <= LENGTH_GAP_S[artist]
}

export async function find(song: TrackQuery): Promise<LyricsResult> {
  const text = `${song.artist} ${plainTitle(song.title)}`
  const { tracks = [] } = await search({ text, types: ['track'], limit: 25, offset: 0 })
  const titled = tracks.filter((one) => sameTitle(song.title, one.title))
  const by = (artist: Likeness) => titled.filter((one) => artistLikeness(song.artist, one.artists) === artist)
  const likely = (['same', 'unknown'] as const).flatMap((artist) => by(artist).map(({ id }) => ({ id, artist })))
  for (const { id, artist } of likely.slice(0, OPENED)) {
    const page = await songWithWords(id)
    if (page?.words && !CROSSED_OUT.test(page.words) && asLong(song, page.track, artist)) {
      return { status: 'found', synced: false, lines: page.words.split('\n').map((line) => ({ text: line.trim() })) }
    }
  }
  return { status: 'none' }
}
