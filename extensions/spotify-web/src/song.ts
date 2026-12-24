// One song among Spotify's: which of its tracks it is, the facts Spotify
// keeps of it, and the songs of its radio.

import { bestMatch, fetchJson, foldText, type RecommendedTrack, type RecommendSeed, type TrackFacts, type TrackQuery } from 'songstress/server'
import { fetchPlaylist, ID, idOfUri, search } from './catalogue'
import { sameAlbum, sameVersion } from './match'
import { trackDetails } from './metadata'
import { BROWSER, player } from './session'

/** The Spotify track a song is: its Spotify id, else the search's best. */
async function trackIdOf(song: TrackQuery): Promise<string | null> {
  if (song.ids?.spotify && ID.test(song.ids.spotify)) return song.ids.spotify
  const { tracks = [] } = await search({ text: `${song.title} ${song.artist}`.trim(), types: ['track'], limit: 10, offset: 0 })
  const versions = tracks.filter((track) => sameVersion(song.title, track.title))
  const match = bestMatch(song, versions, (t) => ({ title: t.title, artist: t.artists.join(', '), album: t.album, durationS: t.durationS }), 70)
  return match?.id ?? null
}

async function deezerId(isrc: string): Promise<string | undefined> {
  const found = await fetchJson<{ id?: number }>(`https://api.deezer.com/track/isrc:${encodeURIComponent(isrc)}`, { headers: { 'user-agent': BROWSER } }).catch(() => null)
  return found?.id ? String(found.id) : undefined
}

export async function enrich(song: TrackQuery): Promise<TrackFacts | null> {
  const id = await trackIdOf(song)
  if (!id) return null
  const details = await trackDetails(id)
  if (!details) return { ids: { spotify: id } }
  const { isrc, genre, explicit, album, label, releaseDate } = details
  const deezer = isrc ? await deezerId(isrc) : undefined
  // A compilation it is on as well has its own label and date, not the song's.
  const release = !song.album || sameAlbum(song.album, album) ? { label, releaseDate } : {}
  return { isrc, genre, explicit, ...release, ids: { spotify: id, ...(deezer ? { deezer } : {}) } }
}

/** The songs of the radio Spotify makes from a track or an artist: a playlist
 * of its own, fifty long. */
async function radio(seed: string, limit: number): Promise<RecommendedTrack[]> {
  const answer = await player(`inspiredby-mix/v2/seed_to_playlist/${seed}?response-format=json`)
  const { mediaItems = [] } = JSON.parse(answer ?? '{}') as { mediaItems?: { uri?: string }[] }
  const made = await fetchPlaylist(idOfUri(mediaItems[0]?.uri))
  const others = (made?.tracks ?? []).filter(({ id, artists }) => artists[0] && !seed.endsWith(id))
  return others.slice(0, limit).map(({ title, artists, album, durationS, coverUrl, ids }) => ({ title, artist: artists[0]!, album, durationS, coverUrl, ids }))
}

export async function similarTracks({ title = '', artist = '', album, isrc }: RecommendSeed, limit: number): Promise<RecommendedTrack[]> {
  const id = title && artist ? await trackIdOf({ title, artist, album, isrc }) : null
  return id ? radio(`spotify:track:${id}`, limit) : []
}

export async function artistRadio({ artist = '' }: RecommendSeed, limit: number): Promise<RecommendedTrack[]> {
  if (!artist) return []
  const { artists = [] } = await search({ text: artist, types: ['artist'], limit: 10, offset: 0 })
  const found = artists.find(({ name }) => foldText(name) === foldText(artist))
  return found ? radio(`spotify:artist:${found.id}`, limit) : []
}
