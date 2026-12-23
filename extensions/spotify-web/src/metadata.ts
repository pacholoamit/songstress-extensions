// What Spotify's own metadata says of a track or an album that its web
// player's answers leave out: a track's ISRC and disc, an album's barcode,
// label, genres and date. It answers Protocol Buffers (proto.ts).
//
// From the Mornye "spotify-web" extension 1.10.9 (Copyright 2026 zarzet,
// LGPL-3.0-only; see NOTICE): the fields' numbers as it reads them.

import { base64Bytes, utf8Text } from 'songstress/server'
import { proto, protoAll, protoInt, protoText, type Fields } from './proto'
import { player } from './session'

const BASE62 = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'

/** A base-62 Spotify id as the hex of its 16 bytes. */
function hexGid(id: string): string {
  const bytes: number[] = []
  for (const char of id) {
    let carry = BASE62.indexOf(char)
    if (carry < 0) return ''
    for (let j = 0; j < bytes.length; j++) {
      const total = bytes[j]! * 62 + carry
      bytes[j] = total & 0xff
      carry = total >> 8
    }
    for (; carry > 0; carry >>= 8) bytes.push(carry & 0xff)
  }
  while (bytes.length < 16) bytes.push(0)
  return bytes
    .slice(0, 16)
    .reverse()
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

async function metadata(kind: 'track' | 'album', id: string): Promise<Fields | null> {
  const gid = hexGid(id)
  const answer = gid ? await player(`metadata/4/${kind}/${gid}?market=from_token`, 'base64') : null
  return answer === null ? null : proto(Array.from(base64Bytes(answer)))
}

/** One of the ids (field 10) others know a track or an album by: "isrc", "upc". */
function externalId(of: Fields, type: string): string | undefined {
  const found = protoAll(of, 10).map(proto).find((external) => protoText(external, 1).toLowerCase() === type)
  return found && (protoText(found, 2).toUpperCase() || undefined)
}

/** A date message's year, month and day, as far as it says them. */
function dateOf(date: Fields): string | undefined {
  const [year = 0, month = 0, day = 0] = [1, 2, 3].map((n) => protoInt(date, n))
  if (!year) return undefined
  const parts = month && day ? [month, day] : month ? [month] : []
  return [String(year), ...parts.map((n) => String(n).padStart(2, '0'))].join('-')
}

export interface TrackDetails {
  isrc?: string
  discNumber?: number
  explicit: boolean
  /** The album it is on. */
  album: string
  label?: string
  genre?: string
  releaseDate?: string
}

export async function trackDetails(id: string): Promise<TrackDetails | null> {
  const track = await metadata('track', id)
  if (!track) return null
  const album = proto(protoAll(track, 3)[0] ?? [])
  return {
    isrc: externalId(track, 'isrc'),
    discNumber: protoInt(track, 6) || undefined,
    explicit: protoInt(track, 9) !== 0,
    album: protoText(album, 2),
    label: protoText(album, 5) || undefined,
    genre: protoAll(album, 8).map(utf8Text).filter(Boolean).join('; ') || undefined,
    releaseDate: dateOf(proto(protoAll(album, 6)[0] ?? [])),
  }
}

/** An album's barcode. */
export async function upcOf(id: string): Promise<string | undefined> {
  const album = await metadata('album', id)
  return album ? externalId(album, 'upc') : undefined
}
