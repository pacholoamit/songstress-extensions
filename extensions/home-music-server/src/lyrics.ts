// A song's lyrics, as its Jellyfin has them beside the file.

import { nullIfMissing, type LyricsLine, type LyricsResult, type TrackQuery } from 'songstress/server'
import { seconds } from './items'
import { findSong } from './library'
import { ask } from './session'

interface Lyrics {
  Lyrics?: { Text?: string | null; Start?: number | null }[]
}

/** How alike the song must be: its title, its artist and nearly its length, or the words come at the wrong time. */
const SAME_SONG = 90

export async function lyrics(song: TrackQuery): Promise<LyricsResult> {
  const found = await findSong(song, SAME_SONG)
  if (!found?.HasLyrics) return { status: 'none' }
  const answer = await nullIfMissing(() => ask<Lyrics>(`/Audio/${found.Id}/Lyrics`), [400, 404])
  const lines = (answer?.Lyrics ?? []).map((line): LyricsLine => ({ text: line.Text ?? '', ...(typeof line.Start === 'number' ? { startS: seconds(line.Start) ?? 0 } : {}) }))
  if (!lines.some((line) => line.text.trim())) return { status: 'none' }
  return { status: 'found', synced: lines.every((line) => line.startS !== undefined), lines }
}
