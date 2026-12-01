// What an extension's code sets of its surfaces (SPEC.md section 10,
// "Surfaces"): its sidebar entries' badges, its context keys, what its status
// items show, and whether its overlays are shown. The server keeps what the
// server entry set, for each member and for every member; an app keeps what
// client code set on that device, in memory. An app reads every layer with
// `readSurfaceState` and lays them with `mergeSurfaceState`: this device's
// over the member's over every member's, key by key.

import type { ContextKey } from '../manifest/types.generated'
import { readStatus } from './tree'
import type { AssetSize, DrawnStatus } from './types'

/** What code set of one extension's surfaces, as an app reads it. */
export interface SurfaceState {
  /** A sidebar entry's badge, by the entry's id: a count from 1 to 9999, or a dot. */
  badges: Record<string, number | 'dot'>
  /** A context key's value, by its key (read as `ctx.<key>`). */
  context: Record<string, boolean | number | string>
  /** What a status item shows in place of its renderer's answer, by its id. */
  status: Record<string, DrawnStatus>
  /** Code's word on an overlay, by its id: shown (true) or hidden (false). */
  overlays: Record<string, boolean>
}

/** What one extension declares, which a state is held to. */
export interface SurfaceDeclared {
  /** The ids of `contributes.sidebar`'s entries. */
  sidebar: readonly string[]
  /** `contributes.context`'s keys and their types. */
  context: readonly { key: string; type: ContextKey['type'] }[]
  /** The ids of `contributes.status`. */
  status: readonly string[]
  /** The ids of `contributes.overlays`. */
  overlays: readonly string[]
  /** The package's images, which a status item's sprite is held to. */
  assets?: readonly AssetSize[]
}

/**
 * What a state holds and how often it may change, at most. The server holds
 * the server entry's writes to them and an app holds client code's; an app
 * reads what it is handed with them again.
 * @example
 * ```ts
 * import { SURFACE_CAPS } from 'songstress/ui/reader'
 *
 * // A badge over the cap is refused: say "99+" yourself if you count more.
 * const badge = Math.min(4200, SURFACE_CAPS.badge)
 * ```
 */
export const SURFACE_CAPS = {
  /** One extension's state as JSON text, in UTF-16 units: an app checks the length before it parses. */
  bytes: 16384,
  /** The largest count a badge shows. */
  badge: 9999,
  /** A context key's text, in characters. */
  contextText: 100,
  /** A status item's value set from code, as JSON text. */
  statusBytes: 4096,
  /** Writes of one extension's client code a second on one device, and the burst: held by the app. */
  deviceWrites: 10,
  deviceBurst: 20,
  /** Writes of the server entry a second for one member, and the burst: held by the server. */
  memberWrites: 10,
  memberBurst: 20,
  /** Writes of the server entry a second for every member (left out `user`), and the burst. */
  wideWrites: 1,
  wideBurst: 5,
  /** States pushed to one member's apps a second, for one extension: the newest wins. */
  pushes: 4,
} as const

type Raw = Record<string, unknown>

/** What a context key holds. */
type ContextKeyType = ContextKey['type']

const isRecord = (value: unknown): value is Raw => typeof value === 'object' && value !== null && !Array.isArray(value)

/** Each of `value`'s declared entries that `read` keeps. */
function keptOf<Value>(value: unknown, declared: readonly string[], read: (item: unknown, id: string) => Value | null): Record<string, Value> {
  const out: Record<string, Value> = {}
  if (!isRecord(value)) return out
  for (const id of declared) {
    if (!Object.hasOwn(value, id)) continue
    const kept = read(value[id], id)
    if (kept !== null) out[id] = kept
  }
  return out
}

/** A badge: a whole count from 1 to the cap, or "dot"; null for none or anything else. */
function badgeOf(value: unknown): number | 'dot' | null {
  if (value === 'dot') return 'dot'
  return Number.isSafeInteger(value) && (value as number) >= 1 && (value as number) <= SURFACE_CAPS.badge ? (value as number) : null
}

/** Whether a status item's value is within `SURFACE_CAPS.statusBytes` as JSON, however it was handed. */
function fitsStatus(value: unknown): boolean {
  try {
    return (JSON.stringify(value) ?? '').length <= SURFACE_CAPS.statusBytes
  } catch {
    return false
  }
}

/** A context value of its key's declared type; null for anything else. */
function contextOf(value: unknown, type: ContextKeyType | undefined): boolean | number | string | null {
  if (type === 'boolean') return typeof value === 'boolean' ? value : null
  if (type === 'number') return typeof value === 'number' && Number.isFinite(value) ? value : null
  if (type === 'string') return typeof value === 'string' && value.length <= SURFACE_CAPS.contextText ? value : null
  return null
}

/**
 * One layer of an extension's state, as an app reads what it was handed (the
 * server's answer, a push, or client code's own writes): each badge, key,
 * status item and overlay the extension declares, read by its rules; anything
 * else left out. A text is checked against `SURFACE_CAPS.bytes` before it is
 * parsed; one over it, or one that is not JSON, reads as an empty state.
 * @param value - The state, as JSON text or as parsed JSON.
 * @param declared - What the extension declares.
 * @example
 * ```ts
 * import { readSurfaceState } from 'songstress/ui/reader'
 *
 * const declared = { sidebar: ['inbox'], context: [{ key: 'asleep', type: 'boolean' as const }], status: [], overlays: ['pet'] }
 * const state = readSurfaceState({ badges: { inbox: 3, other: 1 }, context: { asleep: 'yes' }, overlays: { pet: false } }, declared)
 * // { badges: { inbox: 3 }, context: {}, status: {}, overlays: { pet: false } }
 * ```
 */
export function readSurfaceState(value: unknown, declared: SurfaceDeclared): SurfaceState {
  let raw: unknown = value
  if (typeof value === 'string') {
    try {
      raw = value.length <= SURFACE_CAPS.bytes ? JSON.parse(value) : null
    } catch {
      raw = null
    }
  }
  const state = isRecord(raw) ? raw : {}
  const types = new Map(declared.context.map((item) => [item.key, item.type]))
  return {
    badges: keptOf(state.badges, declared.sidebar, badgeOf),
    context: keptOf(state.context, [...types.keys()], (item, key) => contextOf(item, types.get(key))),
    status: keptOf(state.status, declared.status, (item) => (fitsStatus(item) ? readStatus(item, declared.assets) : null)),
    overlays: keptOf(state.overlays, declared.overlays, (item) => (typeof item === 'boolean' ? item : null)),
  }
}

/**
 * Layers of one extension's state laid one over another, key by key: a later
 * layer's value stands over an earlier one's. An app lays every member's,
 * then the member's, then this device's.
 * @param layers - The layers, the lowest first.
 * @example
 * ```ts
 * import { mergeSurfaceState } from 'songstress/ui/reader'
 *
 * const empty = { badges: {}, context: {}, status: {}, overlays: {} }
 * const merged = mergeSurfaceState({ ...empty, badges: { inbox: 2 } }, { ...empty, badges: { inbox: 'dot' } })
 * // merged.badges.inbox === 'dot'
 * ```
 */
export function mergeSurfaceState(...layers: SurfaceState[]): SurfaceState {
  const merged: SurfaceState = { badges: {}, context: {}, status: {}, overlays: {} }
  for (const layer of layers) {
    Object.assign(merged.badges, layer.badges)
    Object.assign(merged.context, layer.context)
    Object.assign(merged.status, layer.status)
    Object.assign(merged.overlays, layer.overlays)
  }
  return merged
}
