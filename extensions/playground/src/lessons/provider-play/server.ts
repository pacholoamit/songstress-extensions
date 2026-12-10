import { type DownloadProvider, type PlayProvider, songstress } from 'songstress/server'
import { PAGE, SOURCE, TRACKS, trackNamed } from '../providers/catalogue'
import { whereGranted } from '../../kit/guards'
import { practiceOnly } from '../providers/source'

// #region example
// Where the audio would be: Songstress fetches it itself, under the
// extension's `network` permission. These addresses lead nowhere.
const AUDIO = `${PAGE}/audio`

export const play: PlayProvider = {
  // A track its search found; null when it has no audio for it.
  resolve: (track) => TRACKS.some((one) => one.id === track.id)
    ? { url: `${AUDIO}/${track.id}.ogg`, container: 'ogg' } : null,
}

export const download: DownloadProvider = {
  // First: has it this song, and under what id?
  check(song) {
    const track = trackNamed(song.title, song.artist)
    return track ? { available: true, id: track.id } : { available: false }
  },
  // Then: where a quality the manifest lists is. One file, or segments
  // Songstress joins itself; facts it may write into the file's tags.
  locate: ({ id, quality }) => TRACKS.some((one) => one.id === id)
    ? {
      location: quality === 'lossless'
        ? { kind: 'file', url: `${AUDIO}/${id}.flac`, container: 'flac' }
        : { kind: 'segments', container: 'm4a',
          initUrl: `${AUDIO}/${id}/init.mp4`,
          urls: [1, 2].map((part) => `${AUDIO}/${id}/${part}.m4s`) },
      tags: { genre: 'Practice' },
    }
    : null,
}

// Registered for real, they answer Songstress with nothing: there is
// no audio here to fetch. They run in place, in this lesson.
const { providers } = songstress
whereGranted('providers', () => {
  providers.play.register(SOURCE, practiceOnly('play', play))
  providers.download.register(SOURCE, practiceOnly('download', download))
})
// #endregion
