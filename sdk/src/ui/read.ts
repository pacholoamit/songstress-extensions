import type { LibraryType, Placed } from '../api/index'
import { isPlainPath } from '../paths'
import { imageFileName } from './files'
import { listOf, numberOf, objectOf, textOf } from './json'
import { UI_CAPS as CAPS } from './caps'
import { WIDTHS } from './tokens'
import type { AssetSize, DrawnBlock, SignedImage, UnknownNode } from './types'

/**
 * What every reader of an extension's tree shares. A tree is untrusted: it
 * came from an extension's code by way of the server, or from its client
 * code's worker. A part that is missing or of another type is left out, text
 * is clipped, a number outside its range is left out, and a tree over a cap
 * is not drawn at all.
 *
 * How a tree is counted, the same in every reader (the runtime's, the apps',
 * the server's): every node is one of `UI_CAPS.nodes` (a block, a row, a
 * card, a tree's node, a field, a section, a tab, a table's row, a row's
 * leading and trailing part; a row's badge and its menu are part of the row,
 * none of them); every list of blocks, rows or nodes inside a
 * node is one level of `UI_CAPS.depth`; every function of client code (a
 * `{ "$handler": n }`) is one of `UI_CAPS.handlers`; every canvas one of
 * `UI_CAPS.canvases`.
 */

/** A tree over a cap: thrown wherever the cap is passed, caught where the
 * reading began. */
export class TooLarge extends Error {}

/** How much of one tree is left to read, how deep the reading is, and the
 * package's images by path when the reader was told them. */
export interface Reading {
  nodes: number
  depth: number
  handlers: number
  canvases: number
  assets: ReadonlyMap<string, AssetSize> | null
}

export const newReading = (assets?: readonly AssetSize[], nodes: number = CAPS.nodes): Reading => ({
  nodes,
  depth: 0,
  handlers: CAPS.handlers,
  canvases: CAPS.canvases,
  assets: assets ? new Map(assets.map((asset) => [asset.path, asset])) : null,
})

/** Counts one node. */
export function spend(reading: Reading): void {
  reading.nodes -= 1
  if (reading.nodes < 0) throw new TooLarge()
}

/** Counts one of a cap of `reading`'s other than nodes. */
export function spendOne(reading: Reading, cap: 'handlers' | 'canvases'): void {
  reading[cap] -= 1
  if (reading[cap] < 0) throw new TooLarge()
}

/** Reads what a block holds, one level deeper. */
export function deeper<Value>(reading: Reading, read: () => Value): Value {
  if (reading.depth >= CAPS.depth) throw new TooLarge()
  reading.depth += 1
  try {
    return read()
  } finally {
    reading.depth -= 1
  }
}

/** A list of at most `max` items; a longer one is over the cap. */
export function capped(value: unknown, max: number): unknown[] {
  const list = listOf(value)
  if (list.length > max) throw new TooLarge()
  return list
}

/** `value` as text of at most `max` characters. Clipped by character, so no
 * emoji is cut in half. */
export function clipped(value: unknown, max: number = CAPS.title): string {
  const text = textOf(value)
  return text.length <= max ? text : Array.from(text).slice(0, max).join('')
}

/** `value` when it is one of `allowed`. */
export const choice = <Value extends string | number>(value: unknown, allowed: readonly Value[]): Value | undefined =>
  (allowed as readonly unknown[]).includes(value) ? (value as Value) : undefined

/** `value` when it is true or false. */
export const flag = (value: unknown): boolean | undefined => (typeof value === 'boolean' ? value : undefined)

/** `value` when it is a whole number from `least` to `most`. */
export function whole(value: unknown, least: number, most: number): number | undefined {
  const number = numberOf(value)
  return number !== null && Number.isInteger(number) && number >= least && number <= most ? number : undefined
}

/** `value` when it is a number from `least` to `most`. */
export function within(value: unknown, least: number, most: number): number | undefined {
  const number = numberOf(value)
  return number !== null && number >= least && number <= most ? number : undefined
}

/** The largest number a 32-bit float carries. */
const FLOAT_MAX = 3.4028234663852886e38

/** `value` when it is a number no larger than a 32-bit float carries (both
 * phones hand a slider's numbers to the system as one), else `null`. */
const floatOf = (value: unknown): number | null => {
  const number = numberOf(value)
  return number !== null && Math.abs(number) <= FLOAT_MAX ? number : null
}

/** A slider's bounds, its step and its value held between the bounds, each a
 * number a 32-bit float carries: `null` without bounds, or with a minimum a
 * float does not hold below the maximum. A step a float makes nothing, or one
 * longer than the range, is left out; a step of any count is kept (the apps
 * draw no ticks past a few). */
export function rangeOf(raw: Record<string, unknown>): { minimum: number; maximum: number; value?: number; step?: number } | null {
  const minimum = floatOf(raw.minimum)
  const maximum = floatOf(raw.maximum)
  if (minimum === null || maximum === null || Math.fround(minimum) >= Math.fround(maximum)) return null
  const range: { minimum: number; maximum: number; value?: number; step?: number } = { minimum, maximum }
  const value = floatOf(raw.value)
  if (value !== null) range.value = Math.min(maximum, Math.max(minimum, value))
  const step = floatOf(raw.step)
  if (step !== null && Math.fround(step) > 0 && step <= maximum - minimum) range.step = step
  return range
}

/** A number held between 0 and 1. */
export const fraction = (value: number): number => Math.min(1, Math.max(0, value))

/** Whether `year`, `month` and `day` (a month from 1) are a day of the
 * Gregorian calendar: 29 February only in a leap year. Every reader holds a
 * day to this, by arithmetic, never by an engine's own reading of a date. */
export function isDay(year: number, month: number, day: number): boolean {
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0)
  const days = month === 2 ? (leap ? 29 : 28) : [4, 6, 9, 11].includes(month) ? 30 : 31
  return month >= 1 && month <= 12 && day >= 1 && day <= days
}

/** A day as YYYY-MM-DD, when it is a real one. */
function dayOf(value: unknown): string | undefined {
  const text = textOf(value)
  const at = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text)
  return at && isDay(Number(at[1]), Number(at[2]), Number(at[3])) ? text : undefined
}

/** A date's day and the first and last that may be chosen, each a real day:
 * the two bounds kept only when the first is no later than the last (a native
 * picker ends the app on a range the wrong way round), and the day held
 * between those kept, as a slider's value is (so no control moves it and
 * reports a change no finger made). YYYY-MM-DD orders as the days do. */
export function putDays(node: { value?: string; minimum?: string; maximum?: string }, raw: Record<string, unknown>): void {
  let minimum = dayOf(raw.minimum)
  let maximum = dayOf(raw.maximum)
  if (minimum !== undefined && maximum !== undefined && minimum > maximum) minimum = maximum = undefined
  let value = dayOf(raw.value)
  if (value !== undefined && minimum !== undefined && value < minimum) value = minimum
  if (value !== undefined && maximum !== undefined && value > maximum) value = maximum
  put(node, 'value', value)
  put(node, 'minimum', minimum)
  put(node, 'maximum', maximum)
}

/** Sets `key` when `value` says something: a part that is absent or empty is
 * left out, as the SDK's optional fields are. */
export function put<Node extends object, Key extends keyof Node>(
  node: Node,
  key: Key,
  value: Node[Key] | undefined | null | '',
): void {
  if (value !== undefined && value !== null && value !== '') node[key] = value
}

/** A node's name among its siblings. */
export function putKey(node: { key?: string }, raw: Record<string, unknown>): void {
  put(node, 'key', clipped(raw.key, CAPS.key))
}

/** What every block may also say: its key, and how it takes its parent's
 * room. */
export function putPlaced(node: Placed, raw: Record<string, unknown>): void {
  putKey(node, raw)
  put(node, 'grow', flag(raw.grow))
  put(node, 'width', choice(raw.width, WIDTHS))
}

export const LIBRARY_TYPES: readonly LibraryType[] = ['song', 'album', 'artist', 'playlist']

/** The longest address an app follows or fetches. */
const MAX_ADDRESS = 2000

/** The longest path of one of the package's images. */
const MAX_ASSET_PATH = 200

/** An http or https address, else "": the only addresses a tree may name. */
export function webAddress(value: unknown): string {
  const text = textOf(value)
  return text.length <= MAX_ADDRESS && /^https?:\/\/[^\s/]+(\/\S*)?$/i.test(text) ? text : ''
}

/**
 * Whether `value` is an address an app follows or fetches for a tree: http
 * or https, with a host, no spaces, and 2,000 characters at most. An
 * `openUrl` action or an image with any other address is left out.
 * @param value - The address.
 * @example
 * ```ts
 * import { isWebAddress } from 'songstress/ui'
 *
 * isWebAddress('https://example.com/album/1') // true
 * isWebAddress('ftp://example.com/album/1') // false
 * ```
 */
export function isWebAddress(value: unknown): value is string {
  return value !== '' && webAddress(value) === value
}

/** The path of one of the package's images, else "": a plain path inside the
 * package (no "..", no backslash, no leading slash), at most 200 characters.
 * A path is looked up in the extension's list of assets, never joined into
 * an address. */
export function assetPath(value: unknown): string {
  const path = textOf(value)
  return path.length <= MAX_ASSET_PATH && isPlainPath(path) ? path : ''
}

/** A SHA-256 in hex, as the server names a member's file it resolved. */
const SHA256 = /^[0-9a-f]{64}$/

/** A picture: a cover of the library, an image on the web (which the app
 * fetches through the server, never from the device), one of the package's
 * own images, or one of the extension's files that is an image (with the
 * digest the server found it by, in a tree the server rendered). */
export function imageOf(value: unknown): SignedImage | undefined {
  const raw = objectOf(value)
  const cover = choice(raw.cover, LIBRARY_TYPES)
  const id = clipped(raw.id)
  if (cover && id) return { cover, id }
  if (raw.asset !== undefined) {
    const asset = assetPath(raw.asset)
    return asset ? { asset } : undefined
  }
  if (raw.file !== undefined) {
    const file = imageFileName(raw.file)
    if (!file) return undefined
    return typeof raw.sha256 === 'string' && SHA256.test(raw.sha256) ? { file, sha256: raw.sha256 } : { file }
  }
  const url = webAddress(raw.url)
  if (!url) return undefined
  // The server's signature of the address, which its image route asks for.
  const sig = clipped(raw.sig, 100)
  return sig ? { url, sig } : { url }
}

/** A node of a type this app does not know. */
export const unknownNode = (raw: Record<string, unknown>): UnknownNode => ({
  type: 'unknown',
  name: clipped(raw.type, 40),
})

/** A block of a type the reader knows. */
export type KnownBlock = Exclude<DrawnBlock, UnknownNode>

/** Readers of blocks by type, as the entries of a table of them. */
export type BlockEntries = readonly (readonly [string, (raw: Record<string, unknown>, reading: Reading) => KnownBlock | null])[]

/** A reader by node type. A Map, never an object: a tree names its own
 * types, and "constructor" is no type. */
export type Readers<Node> = ReadonlyMap<string, (raw: Record<string, unknown>, reading: Reading) => Node | null>

/**
 * Each item of `list` read by its type: a type nobody reads becomes an
 * unknown node, an item its reader refuses (a part it needs is missing) is
 * left out. Every item counts against the tree's size. `place` reads what
 * every node of this list may also say (a key; a block's room).
 */
export function readEach<Node extends object>(
  list: unknown[],
  readers: Readers<Node>,
  reading: Reading,
  place?: (node: Node, raw: Record<string, unknown>) => void,
): (Node | UnknownNode)[] {
  const out: (Node | UnknownNode)[] = []
  for (const item of list) {
    spend(reading)
    const raw = objectOf(item)
    const type = textOf(raw.type)
    // Something with no type at all is nothing to draw, not something newer.
    if (!type) continue
    const read = readers.get(type)
    if (!read) {
      out.push(unknownNode(raw))
      continue
    }
    const node = read(raw, reading)
    if (!node) continue
    place?.(node, raw)
    out.push(node)
  }
  return out
}

/** One node of a slot that holds one (a row's leading part, its trailing
 * part), read by its type from the few the slot takes; any other is left
 * out. It counts as a node of the tree. */
export function oneOf<Node extends { key?: string }>(value: unknown, readers: Readers<Node>, reading: Reading): Node | undefined {
  if (value === undefined || value === null) return undefined
  spend(reading)
  const raw = objectOf(value)
  const node = readers.get(textOf(raw.type))?.(raw, reading) ?? undefined
  if (node) putKey(node, raw)
  return node
}
