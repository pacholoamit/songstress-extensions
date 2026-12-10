import { type LyricsProvider, songstress } from 'songstress/server'
import { LYRICS, SOURCE, trackNamed } from '../providers/catalogue'
import { whereGranted } from '../../kit/guards'
import { practiceOnly } from '../providers/source'

// #region example
export const lyrics: LyricsProvider = {
  // The song as its tags name it: its title and artist, perhaps its
  // album, its length and its ISRC.
  find(song) {
    const track = trackNamed(song.title, song.artist)
    // Synced: each line with its startS, in order. Plain: none with one.
    // "instrumental": a song without words. "none": not known here.
    return (track && LYRICS[track.id]) ?? { status: 'none' }
  },
}

// Registered for real, it answers the server's nightly pass with "none":
// that pass asks for every member at once, and writes what it is told
// into the library. So it runs in place, in this lesson, alone.
whereGranted('providers', () => songstress.providers.lyrics.register(SOURCE,
  practiceOnly('lyrics', lyrics)))
// #endregion
