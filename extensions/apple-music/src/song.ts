// One song among Apple Music's: which of them it is, the facts Apple keeps of
// it, and songs from the albums Apple sets beside its own.

import { bestMatch, foldText, type CatalogTrack, type RecommendedTrack, type RecommendSeed, type TrackFacts, type TrackQuery } from 'songstress/server'
import { albumIdOf, present, readSong, s, songOf, type Listing, type Resource } from './catalogue'
import { catalog } from './session'

/** The words that make a title another recording. A remaster is the same one. */
const VERSION = /\b(?:mix|remix|live|acoustic|demo|instrumental|karaoke|edit|extended|slowed|sped|cover|nightcore)\b/

/** The versions a title names, in brackets or after a dash: "flyboy remix". */
const versionsIn = (title: string): string[] => title.split(/[()[\]]| [-–—] /).slice(1).map(foldText).filter((part) => VERSION.test(part))

/** Apple's title names the versions wanted and no other: the SDK's matcher
 * would take "Shelter (Mat Zo Remix)" for "Shelter", by the same artist. */
function sameVersion(wanted: string, apple: string): boolean {
  const [asked, named] = [versionsIn(wanted), versionsIn(apple)]
  return asked.length === named.length && asked.every((version, n) => named[n]!.includes(version))
}

/** The songs a search finds that are the version the song is. */
async function versionsOf(song: TrackQuery): Promise<Resource[]> {
  const term = `${song.title} ${song.artist}`.trim()
  const listing = term ? await catalog<Listing>('search', { term, types: 'songs', limit: 10 }) : null
  return (listing?.results?.songs?.data ?? []).filter(({ attributes }) => sameVersion(song.title, s(attributes?.name)))
}

/** The one that is this song, by its ISRC or by its title, its artist, its
 * album and its length: none when the best is weak. */
function best(song: TrackQuery, songs: Resource[]): Resource | null {
  const tags = ({ attributes: a = {} }: Resource) => ({ title: s(a.name), artist: s(a.artistName), album: s(a.albumName), durationS: Number(a.durationInMillis ?? 0) / 1000, isrc: s(a.isrc) })
  return bestMatch(song, songs, tags, 70)
}

/** The song to read the words of: another release of it has the same ones,
 * under an ISRC of its own. */
export async function findForWords(song: TrackQuery): Promise<Resource | null> {
  const songs = await versionsOf(song)
  return best(song, songs) ?? best({ ...song, isrc: undefined }, songs)
}

/** "Music", which Apple lists with every genre, in its storefronts' languages. */
const EVERY_GENRE = new Set(['Music', 'Musique', 'Musik', 'Musica', 'Música', 'ミュージック', '음악'])

function genreOf(song: Resource): string | undefined {
  const names = (song.attributes?.genreNames as string[] | undefined) ?? []
  return names.filter((name) => !EVERY_GENRE.has(name)).join('; ') || undefined
}

/** A title without its kind, its edition or who else is on it: "Plastic
 * Beach (Deluxe Version)" and "Plastic Beach (feat. Mick Jones)" are one. */
const bare = (title: string): string => foldText(title.replace(/ - (?:Single|EP)$/, '').replace(/\s*[([].*$/, ''))

export async function enrich(track: TrackQuery): Promise<TrackFacts | null> {
  const known = track.ids?.itunes ? await readSong(track.ids.itunes) : null
  const found = known ?? (await readSong(best(track, await versionsOf(track))?.id ?? ''))
  const song = found && songOf(found.song)
  if (!found || !song) return null
  const { name, recordLabel, releaseDate } = found.album?.attributes ?? {}
  // A compilation it is on as well has its own label and date, not the song's.
  const own = !track.album || bare(track.album) === bare(s(name))
  const release = own ? { label: s(recordLabel) || undefined, releaseDate: s(releaseDate) || song.releaseDate } : { releaseDate: song.releaseDate }
  return { isrc: song.isrc, ids: { itunes: song.id }, explicit: song.explicit, genre: genreOf(found.song), ...release }
}

/** An album's songs, the one it is named after first. */
function titleFirst(album: Resource): CatalogTrack[] {
  const songs = present((album.relationships?.tracks?.data ?? []).map((song) => songOf(song, album)))
  const name = bare(s(album.attributes?.name))
  const at = Math.max(songs.findIndex((song) => bare(song.title) === name), 0)
  return [...songs.slice(at, at + 1), ...songs.slice(0, at), ...songs.slice(at + 1)]
}

/** A song of each album, then a second of each, and on. */
function inTurn<T>(lists: T[][]): T[] {
  const longest = Math.max(0, ...lists.map((list) => list.length))
  return Array.from({ length: longest }, (_, n) => lists.flatMap((list) => list.slice(n, n + 1))).flat()
}

export async function similarTracks({ title = '', artist = '', album, isrc }: RecommendSeed, limit: number): Promise<RecommendedTrack[]> {
  if (!title || !artist) return []
  const seed = { title, artist, album, isrc }
  const found = best(seed, await versionsOf(seed))
  const albumId = found && albumIdOf(found)
  if (!albumId) return []
  // Two songs of an album at least, before another is asked for.
  const albums = Math.min(20, Math.max(5, Math.ceil(limit / 2)))
  const beside = await catalog<Listing>(`albums/${albumId}/view/you-might-also-like`, { 'include[albums]': 'tracks,artists', limit: albums })
  const songs = inTurn((beside?.data ?? []).map(titleFirst)).filter((song) => song.artists[0])
  return songs.slice(0, limit).map((song) => ({ title: song.title, artist: song.artists[0]!, album: song.album, isrc: song.isrc, durationS: song.durationS, coverUrl: song.coverUrl, ids: song.ids }))
}
