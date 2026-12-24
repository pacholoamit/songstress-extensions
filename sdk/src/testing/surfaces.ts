// What code sets of its surfaces (API 0.1.13), kept by the mock host as
// Songstress keeps it: the server entry's for one member or for every member,
// client code's for this device. Each call is held to what the manifest
// declares, when the test gave its `contributes`, and to the rules a server
// and an app read each value by; the state reads as an app reads it.

import { SongstressError } from '../api/common'
import type { ContextValue, ForUser, SidebarBadge, SurfaceAudience } from '../api/index'
import { mergeSurfaceState, SURFACE_CAPS, type SurfaceState } from '../ui/surface'
import { readStatus } from '../ui/tree'
import { postToView } from './views'
import { MEMBER } from './work'

/** What the mock host keeps of the surfaces, and its answers to the calls that set them. */
export interface Surfaces {
  readonly answers: Record<string, (...args: never[]) => unknown>
  state(userId?: string): SurfaceState
}

type Contributes = Readonly<Record<string, unknown>> | undefined

const empty = (): SurfaceState => ({ badges: {}, context: {}, status: {}, overlays: {} })

const invalid = (message: string) => new SongstressError('invalid', message)

/** The ids the manifest declares of one kind, or null when the test gave no `contributes`. */
function idsOf(contributes: Contributes, kind: string, key = 'id'): readonly string[] | null {
  if (contributes === undefined) return null
  const list = contributes[kind]
  return Array.isArray(list) ? list.map((item) => String((item as Record<string, unknown>)[key])) : []
}

function held(contributes: Contributes, kind: string, id: unknown, key = 'id'): string {
  const ids = idsOf(contributes, kind, key)
  if (typeof id !== 'string' || (ids !== null && !ids.includes(id))) {
    throw invalid(`The manifest declares no ${kind === 'context' ? 'key' : 'id'} ${JSON.stringify(id)} under contributes.${kind}.`)
  }
  return id
}

function badgeOf(badge: unknown): number | 'dot' | null {
  if (badge === null || badge === 0) return null
  if (badge === 'dot' || (Number.isSafeInteger(badge) && (badge as number) >= 1 && (badge as number) <= SURFACE_CAPS.badge)) return badge as number | 'dot'
  throw invalid(`A badge is a whole count from 1 to ${SURFACE_CAPS.badge}, "dot", or null or 0 for none.`)
}

function contextOf(contributes: Contributes, key: string, value: unknown): boolean | number | string | null {
  if (value === null) return null
  const declared = (contributes?.context as { key: string; type: string }[] | undefined)?.find((item) => item.key === key)
  const type = declared?.type ?? typeof value
  const fits =
    (type === 'boolean' && typeof value === 'boolean') ||
    (type === 'number' && typeof value === 'number' && Number.isFinite(value)) ||
    (type === 'string' && typeof value === 'string' && value.length <= SURFACE_CAPS.contextText)
  if (!fits) throw invalid(`The key ${key} holds a ${type} (a text of ${SURFACE_CAPS.contextText} characters at most), or null.`)
  return value as boolean | number | string
}

/** The layer a call writes: this device's, or, from the server entry, the member's or every member's (`*`), said in
 * words as the server asks: left out, or anything else, is `invalid`. */
function layerOf(side: 'server' | 'client', who?: unknown): string {
  if (side === 'client') return 'device'
  const keys = who && typeof who === 'object' ? Object.keys(who) : []
  const named = who as Partial<ForUser & { everyone: unknown }>
  if (keys.length === 1 && named.everyone === true) return '*'
  if (keys.length === 1 && typeof named.userId === 'string' && named.userId !== '') return named.userId
  throw invalid('Name a member as { userId }, or every member as { everyone: true }.')
}

export function createSurfaces(contributes: Contributes, side: 'server' | 'client'): Surfaces {
  const layers = new Map<string, SurfaceState>()
  const layer = (name: string) => {
    const found = layers.get(name) ?? empty()
    layers.set(name, found)
    return found
  }
  const set = <Value>(map: Record<string, Value>, key: string, value: Value | null) => {
    if (value === null) delete map[key]
    else map[key] = value
  }
  return {
    answers: {
      'ui.sidebar.setBadge': (id: string, badge: SidebarBadge, who?: SurfaceAudience) =>
        set(layer(layerOf(side, who)).badges, held(contributes, 'sidebar', id), badgeOf(badge)),
      'ui.context.set': (key: string, value: ContextValue, who?: SurfaceAudience) =>
        set(layer(layerOf(side, who)).context, held(contributes, 'context', key, 'key'), contextOf(contributes, key, value)),
      'ui.status.set': (id: string, value: unknown, who?: SurfaceAudience) => {
        const shown = value === null ? null : readStatus(value)
        if (value !== null && shown === null) throw invalid('A status item shows words, an icon or a sprite of the package’s own.')
        set(layer(layerOf(side, who)).status, held(contributes, 'status', id), shown)
      },
      'ui.overlays.show': (id: string, who?: SurfaceAudience) => void (layer(layerOf(side, who)).overlays[held(contributes, 'overlays', id)] = true),
      'ui.overlays.hide': (id: string, who?: SurfaceAudience) => void (layer(layerOf(side, who)).overlays[held(contributes, 'overlays', id)] = false),
      'ui.views.post': (view: string, message: unknown) => postToView(held(contributes, 'views', view), message),
    },
    state(userId = MEMBER) {
      return side === 'client' ? mergeSurfaceState(layer('device')) : mergeSurfaceState(layer('*'), layer(userId))
    },
  }
}
