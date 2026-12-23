// Whether a JioSaavn song is the one wanted. JioSaavn lists one recording
// under several names: "Tum Hi Ho" on its film's album, and "Tum Hi Ho (From
// "Aashiqui 2")" as a single and on every collection after it.

import { foldText, type CatalogTrack, type TrackQuery } from 'songstress/server'

/** What a title says in brackets that is no part of the song's name: who
 * else sings on it, or the film it is from. */
const ASIDE = /\s*[([]\s*(?:(?:feat\.?|ft\.?|featuring|with)\s+[^)\]]+|from\s+["“'][^)\]]+)[)\]]/gi
/** The words that make a title another recording: "(with …)" stays then. */
const VERSION = /\b(?:mix|remix|live|acoustic|demo|instrumental|karaoke|edit|extended|slowed|sped)\b/i
/** How far apart, in seconds, two lengths of one recording may be. */
const LENGTH_GAP_S = 5

/** The title without its asides. */
export function plainTitle(title: string): string {
  return title.replace(ASIDE, (aside) => (VERSION.test(aside) ? aside : '')).trim() || title
}

/** The artist credits share a name. */
function sameArtists(wanted: string, offered: string[]): boolean {
  const names = (credit: string) => credit.split(/[,;&]|\s+(?:feat\.?|ft\.?)\s+/i).map(foldText).filter(Boolean)
  const asked = names(wanted)
  return offered.flatMap(names).some((name) => asked.includes(name))
}

/** The same title by the same artist, whatever album it stands on. */
export function sameSong(wanted: TrackQuery, offered: CatalogTrack): boolean {
  return foldText(plainTitle(wanted.title)) === foldText(plainTitle(offered.title)) && sameArtists(wanted.artist, offered.artists)
}

/** Whether it is the very recording: the same ISRC when both have one,
 * else the same song within five seconds. */
export function sameRecording(wanted: TrackQuery, isrc: string | undefined, offered: CatalogTrack): boolean {
  if (isrc && offered.isrc) return isrc === offered.isrc
  if (!wanted.durationS || !offered.durationS) return false
  return Math.abs(wanted.durationS - offered.durationS) <= LENGTH_GAP_S && sameSong(wanted, offered)
}

/** The one on the album wanted, or the first. */
export function onAlbum<T extends { track: CatalogTrack }>(found: T[], album = ''): T | null {
  const wanted = foldText(plainTitle(album))
  return found.find(({ track }) => wanted && foldText(plainTitle(track.album ?? '')) === wanted) ?? found[0] ?? null
}
