// JioSaavn, as a Songstress source: its catalogue in Search and on pages, the
// facts of a song and the songs like it, a stream to audition, a song to
// acquire in one of its five AAC qualities, and a page of its own with its
// charts and new releases.

import { registerCatalog, songstress } from 'songstress/server'
import { browsePage, collectionPage } from './browse'
import { fetchAlbum, fetchArtist, fetchPlaylist, fetchSong, find, REFERER, resolve, search, similar, type Song } from './catalogue'

const SOURCE = 'jiosaavn'
const BITRATES: Record<string, string> = { 'aac-320': '320', 'aac-160': '160', 'aac-96': '96', 'aac-48': '48', 'aac-12': '12' }

/** The song's file at a quality: its address names the bitrate. */
function atBitrate(media: string, quality: string): string {
  const bitrate = BITRATES[quality] ?? '320'
  return media.replace(/_\d+\.mp4(?=[?#]|$)/, `_${bitrate}.mp4`)
}

const factsOf = ({ track, genre, label }: Song) => ({ isrc: track.isrc, genre, label, releaseDate: track.releaseDate })

registerCatalog(SOURCE, {
  search,
  track: async (id) => (await fetchSong(id))?.track ?? null,
  album: fetchAlbum,
  playlist: fetchPlaylist,
  artist: fetchArtist,
  resolve,
})

songstress.providers.metadata.register(SOURCE, {
  enrich: async (track) => {
    const song = await find(track)
    return song && factsOf(song)
  },
})

songstress.providers.recommend.register(SOURCE, { similarTracks: similar })

songstress.providers.play.register(SOURCE, {
  resolve: async (track) => {
    const song = await fetchSong(track.id)
    return song?.media ? { url: atBitrate(song.media, 'aac-160'), container: 'm4a', headers: { referer: REFERER } } : null
  },
})

songstress.providers.download.register(SOURCE, {
  check: async (track) => {
    const song = await find(track)
    return song ? { available: true, id: song.track.id } : { available: false }
  },
  locate: async ({ id, quality }) => {
    const song = await fetchSong(id)
    if (!song?.media) return null
    return {
      location: { kind: 'file', url: atBitrate(song.media, quality), container: 'm4a', headers: { referer: REFERER } },
      tags: factsOf(song),
    }
  },
})

songstress.ui.pages.register('browse', browsePage)
songstress.ui.pages.register('collection', collectionPage)
