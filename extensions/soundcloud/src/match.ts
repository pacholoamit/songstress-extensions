// Whether a SoundCloud track is the recording a song is. Anyone uploads to
// SoundCloud, so a search for a song finds its remixes, covers and live
// takes beside it, under titles that hold the song's whole name: what tells
// them apart is read here, before the SDK's matcher says which is most like
// the song.

import { foldText, type TrackQuery } from 'songstress/server'

/** What an upload says of itself. */
export interface Upload {
  title: string
  /** Everyone it names: the release's artist, the uploader. */
  names: string[]
  durationS?: number
}

/** The words that make a title another recording of the song. */
const VERSION = /\b(?:mix|remix|live|acoustic|demo|instrumental|karaoke|edit|extended|slowed|sped|mashup|bootleg|cover|nightcore)\b/g
/** What a title says in brackets that is no part of the song's name: who
 * else is on it, or the film it is from. */
const ASIDE = /\s*[([]\s*(?:(?:feat\.?|ft\.?|featuring|with)\s+[^)\]]+|from\s+["“][^)\]]+["”]\s*)[)\]]/gi
/** How far apart, in seconds, two lengths of one recording may be. */
const LENGTH_GAP_S = 15

/** Which recording a title says it is: its version words, "" for the song
 * as it came out (an "Original Mix" is that one). */
function versionOf(title: string): string {
  const words = foldText(title).replace(/\boriginal mix\b/g, ' ').match(VERSION) ?? []
  return [...new Set(words)].sort().join(' ')
}

/** The title without its asides: "(with …)" stays where it names a version. */
export function plainTitle(title: string): string {
  return title.replace(ASIDE, (aside) => (versionOf(aside) ? aside : '')).trim() || title
}

/** Names compared letter by letter: "Jay-Z" and "JAY Z" are one. */
function letters(text: string): string {
  return foldText(text).replaceAll(' ', '')
}

/** Whether an upload's title names every version the song's does: a song
 * wanted as "Shelter (Flyboy Remix)" is no other remix of it. */
function namesVersions(wanted: string, title: string): boolean {
  const said = letters(title)
  const parts = wanted.match(/[([][^)\]]*[)\]]|\s[-–—]\s[^([]*$/g) ?? []
  return parts.filter(versionOf).every((part) => foldText(part).split(' ').every((word) => said.includes(word)))
}

/** The song's own name, where an upload's title says its artist too
 * ("San Holo - Light"): the first of them, where it credits several. */
export function songName(title: string, artist: string): string {
  const [first = '', ...rest] = title.split(/\s[-–—]\s/)
  const by = letters(artist.split(/[,&]/)[0]!)
  return by && rest.length > 0 && letters(first).includes(by) ? rest.join(' - ') : title
}

/** Whether the upload names the song's artist, in its title or as its own. */
function names(artist: string, upload: Upload): boolean {
  const wanted = letters(artist)
  if (letters([upload.title, ...upload.names].join(' ')).includes(wanted)) return true
  return upload.names.map(letters).some((name) => name.length > 2 && wanted.includes(name))
}

/** Whether the upload may be the song's own recording: the same version, by
 * the same artist, as long. */
export function sameRecording(song: TrackQuery, upload: Upload): boolean {
  if (versionOf(song.title) !== versionOf(upload.title) || !namesVersions(song.title, upload.title)) return false
  if (!names(song.artist, upload)) return false
  return !song.durationS || !upload.durationS || Math.abs(song.durationS - upload.durationS) <= LENGTH_GAP_S
}
