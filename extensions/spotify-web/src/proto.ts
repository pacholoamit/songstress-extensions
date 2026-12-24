// Protocol Buffers, as far as a track's metadata needs: Spotify's metadata
// endpoint answers its own protobuf, and the parts read here (an external
// id, a label, a disc's number) are length-delimited fields and varints. The
// other wire types are stepped over. From the Mornye "spotify-web" extension 1.10.9
// (Copyright 2026 zarzet, LGPL-3.0-only; see NOTICE).

import { utf8Text } from 'songstress/server'

/** A message's fields by their numbers: the length-delimited values of each,
 * in order, and its last varint. */
export interface Fields {
  bytes: Map<number, number[][]>
  ints: Map<number, number>
}

/** A reader of a message's bytes, one varint at a time. */
class Reader {
  at = 0
  constructor(readonly bytes: readonly number[]) {}

  varint(): number | null {
    let value = 0
    for (let shift = 1, i = 0; i < 10 && this.at < this.bytes.length; i++, shift *= 128) {
      const b = this.bytes[this.at++]!
      value += (b & 0x7f) * shift
      if ((b & 0x80) === 0) return value
    }
    return null
  }

  /** How many bytes a field of this wire type, no varint, takes after its
   * tag, or -1. */
  size(wire: number): number {
    switch (wire) {
      case 1:
        return 8
      case 2:
        return this.varint() ?? -1
      case 5:
        return 4
    }
    return -1
  }
}

/** One field into `fields`; false at a malformed one. */
function readField(r: Reader, fields: Fields): boolean {
  const tag = r.varint()
  if (tag === null || tag <= 0) return false
  const number = Math.floor(tag / 8)
  if (tag % 8 === 0) {
    const value = r.varint()
    if (value !== null) fields.ints.set(number, value)
    return value !== null
  }
  const size = r.size(tag % 8)
  if (size < 0 || r.at + size > r.bytes.length) return false
  if (tag % 8 === 2) fields.bytes.set(number, [...protoAll(fields, number), r.bytes.slice(r.at, r.at + size)])
  r.at += size
  return true
}

/** The fields of one message; reading stops at the first malformed one. */
export function proto(bytes: readonly number[]): Fields {
  const fields: Fields = { bytes: new Map(), ints: new Map() }
  const r = new Reader(bytes)
  while (r.at < bytes.length && readField(r, fields)) continue
  return fields
}

export function protoAll(fields: Fields, number: number): number[][] {
  return fields.bytes.get(number) ?? []
}

/** The first value of a field, as UTF-8 text. */
export function protoText(fields: Fields, number: number): string {
  const value = protoAll(fields, number)[0]
  return value ? utf8Text(value) : ''
}

/** A field's signed number, 0 when it has none: Spotify's are "zigzag", each
 * sent as twice itself (one less than that below zero). */
export function protoInt(fields: Fields, number: number): number {
  const sent = fields.ints.get(number) ?? 0
  return sent % 2 === 0 ? sent / 2 : -(sent + 1) / 2
}
