// The practice catalogue every Providers lesson answers from: made up, and
// plainly practice. Two artists, two releases, five pieces to practise with.
// No real catalogue's ids and no ISRC (a made-up one could be a real song's),
// and every address is on playground.example, a name kept for examples that
// never leads anywhere: nothing here is fetched, played or downloaded.

import type { CatalogAlbum, CatalogAlbumDetail, CatalogArtist, CatalogArtistDetail, CatalogTrack, LyricsResult } from 'songstress/client'

/** The source's id under every kind, as the manifest declares it. */
export const SOURCE = 'playground'

/** Where the practice catalogue's pages would be: a link the Links part reads. */
export const PAGE = 'https://playground.example'

const track = (id: string, title: string, artist: CatalogArtist, album: CatalogAlbum, trackNumber: number, durationS: number): CatalogTrack => ({
  id,
  title,
  artists: [artist.name],
  artistId: artist.id,
  album: album.title,
  albumId: album.id,
  trackNumber,
  durationS,
  url: `${PAGE}/track/${id}`,
})

export const ROOMS: CatalogArtist = { id: 'rooms', name: 'The Practice Rooms', url: `${PAGE}/artist/rooms` }
export const CLUB: CatalogArtist = { id: 'club', name: 'Metronome Club', url: `${PAGE}/artist/club` }

export const SCALES: CatalogAlbum = {
  id: 'scales',
  title: 'Scales and Arpeggios',
  artists: [ROOMS.name],
  artistId: ROOMS.id,
  kind: 'album',
  releaseDate: '2026-12-01',
  trackCount: 3,
  url: `${PAGE}/album/scales`,
}
export const TEMPO: CatalogAlbum = {
  id: 'tempo',
  title: 'Tempo Studies',
  artists: [CLUB.name],
  artistId: CLUB.id,
  kind: 'ep',
  releaseDate: '2026-12-01',
  trackCount: 2,
  url: `${PAGE}/album/tempo`,
}

export const TRACKS: readonly CatalogTrack[] = [
  track('c-major', 'C Major Scale', ROOMS, SCALES, 1, 16),
  track('a-minor', 'A Minor Arpeggio', ROOMS, SCALES, 2, 12),
  track('a440', 'Tuning Note A440', ROOMS, SCALES, 3, 10),
  track('sixty', 'Sixty Beats a Minute', CLUB, TEMPO, 1, 60),
  track('one-twenty', 'One Hundred Twenty', CLUB, TEMPO, 2, 30),
]

export const ALBUMS: readonly CatalogAlbum[] = [SCALES, TEMPO]
export const ARTISTS: readonly CatalogArtist[] = [ROOMS, CLUB]

/** An album opened by its id, with its tracks; null when the catalogue has none. */
export function albumOf(id: string): CatalogAlbumDetail | null {
  const album = ALBUMS.find((one) => one.id === id)
  return album ? { ...album, tracks: TRACKS.filter((one) => one.albumId === id) } : null
}

/** An artist opened by their id, with their releases and their tracks; null when the catalogue has none. */
export function artistOf(id: string): CatalogArtistDetail | null {
  const artist = ARTISTS.find((one) => one.id === id)
  return artist ? { ...artist, albums: ALBUMS.filter((one) => one.artistId === id), topTracks: TRACKS.filter((one) => one.artistId === id) } : null
}

/** The lyrics the practice source has, by track id: sung in solfège, plain, or none to sing. */
export const LYRICS: Readonly<Record<string, LyricsResult>> = {
  'c-major': {
    status: 'found',
    synced: true,
    lines: ['Do', 'Re', 'Mi', 'Fa', 'Sol', 'La', 'Ti', 'Do'].map((text, at) => ({ text, startS: at * 2 })),
  },
  'a-minor': { status: 'found', synced: false, lines: [{ text: 'A, then C,' }, { text: 'then E,' }, { text: 'and A again.' }] },
  a440: { status: 'instrumental' },
}

/** A piece of the practice catalogue by its title and artist, as a song's tags name it; undefined when it has none. */
export const trackNamed = (title: string, artist: string) =>
  TRACKS.find((one) => same(one.title, title) && one.artists.some((name) => same(name, artist)))

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()
