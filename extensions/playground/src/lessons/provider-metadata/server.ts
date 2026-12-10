import { type ArtistInfoProvider, type ArtworkProvider, type MetadataProvider, songstress } from 'songstress/server'
import { ALBUMS, ARTISTS, PAGE, SOURCE, TRACKS, trackNamed } from '../providers/catalogue'
import { whereGranted } from '../../kit/guards'
import { practiceOnly } from '../providers/source'

const artistNamed = (name: string) => ARTISTS.find((one) => one.name.toLowerCase() === name.trim().toLowerCase())
const albumNamed = (title: string) => ALBUMS.find((one) => one.title.toLowerCase() === title.trim().toLowerCase())
const WHO: Record<string, string> = {
  rooms: 'The Practice Rooms play every scale twice: once slowly, once in time.',
  club: 'Metronome Club keeps time, and nothing else.',
}

// #region example
// Who made the practice pictures and words, as a licence may ask.
const credit = { text: 'Made up for Playground', license: 'CC0 1.0' }

export const metadata: MetadataProvider = {
  // "discography", by the source's own ids.
  releases: (artistId) => ALBUMS.filter((one) => one.artistId === artistId),
  topTracks: (artistId) => TRACKS.filter((one) => one.artistId === artistId),
  releaseTracks: (id) => TRACKS.filter((one) => one.albumId === id),
  // "enrich": the facts a track lacks; null for one it does not know.
  enrich: (track) => trackNamed(track.title, track.artist)
    ? { releaseDate: '2026-12-01', genre: 'Practice' } : null,
}

export const artwork: ArtworkProvider = {
  // Null unless the source can stand behind who the artist is.
  artistPhoto: (artist) => artistNamed(artist.name)
    ? { large: `${PAGE}/photo/${artistNamed(artist.name)?.id}`, credit }
    : null,
  // An address, or an address with its credit.
  albumCover: (album) => albumNamed(album.title)
    ? { url: `${PAGE}/cover/${albumNamed(album.title)?.id}`, credit } : null,
}

export const artistInfo: ArtistInfoProvider = {
  biography: (artist) => {
    const one = artistNamed(artist.name)
    return one ? { text: WHO[one.id] ?? '', language: 'en', credit } : null
  },
  // Most alike first, at most `limit`, by the source's own ids.
  similarArtists: (artist, limit) =>
    ARTISTS.filter((one) => one.name !== artist.name).slice(0, limit),
}

// Registered for real, each answers Songstress with nothing: what they
// answer would reach every member. So they run in place, here alone.
const { providers } = songstress
whereGranted('providers', () => {
  providers.metadata.register(SOURCE, practiceOnly('metadata', metadata))
  providers.artwork.register(SOURCE, practiceOnly('artwork', artwork))
  providers.artistInfo.register(SOURCE,
    practiceOnly('artistInfo', artistInfo))
})
// #endregion
