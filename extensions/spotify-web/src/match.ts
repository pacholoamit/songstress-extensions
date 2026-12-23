// Whether a track of Spotify's is the version a song is. A search for a song
// finds its remixes and live takes beside it, by the same artist and nearly
// as long: the SDK's matcher says which is most like the song, and this which
// may be it at all.

import { foldText } from 'songstress/server'

/** The words that make a title another recording of the song. A remaster is
 * the same one. */
const VERSION = /\b(?:mix|remix|live|acoustic|demo|instrumental|karaoke|edit|extended|slowed|sped|mashup|cover|nightcore)\b/g

function versionOf(title: string): string {
  return [...new Set(foldText(title).match(VERSION))].sort().join(' ')
}

/** Both titles are the same version of a song: "Shelter (Flyboy Remix)" is
 * neither "Shelter" nor "Shelter - Mat Zo Remix". */
export function sameVersion(wanted: string, offered: string): boolean {
  if (versionOf(wanted) !== versionOf(offered)) return false
  const said = foldText(offered).split(' ')
  const named = wanted.split(/[()[\]]|\s[-–—]\s/).slice(1).filter(versionOf)
  return named.every((part) => foldText(part).split(' ').every((word) => said.includes(word)))
}

/** One album's title begins as the other's: "Discovery (Deluxe)" is of
 * "Discovery". */
export function sameAlbum(wanted: string, offered: string): boolean {
  const [one, other] = [foldText(wanted), foldText(offered)]
  return one !== '' && other !== '' && (one.startsWith(other) || other.startsWith(one))
}
