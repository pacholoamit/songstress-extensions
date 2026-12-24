import type { Action } from '../api/index'
import { numberOf, objectOf, textOf } from './json'
import { actionOf } from './actions'
import { UI_CAPS as CAPS } from './caps'
import { clipped } from './read'
import type { Refusal } from './types'

// How an app holds a page, a panel or a status item of an extension's client
// code while it shows it (a "mount"), over the sandbox's bridge as it is: the
// app invokes the target's registered renderer with the render context and a
// session (`MountSession`), and the extension's runtime pushes newer trees by
// calling one member of the bridge's own, `MOUNT_PUSH`. Everything that comes
// back is hostile text: `readUpdate` reads it field by field, and the tree
// inside it is read with the same readers as any other.

/** The bridge member a mount pushes a newer tree, an acknowledgement or an
 * error through. It is the bridge's, not the API's: no extension calls it by
 * name, and the server refuses any member that starts with `$`. */
export const MOUNT_PUSH = '$ui.render'

/** The most targets one extension's client code holds mounted at once. */
export const MOUNT_LIMIT = 16

/** The longest mount id: `"<kind>:<id>#<count>"`, made by the app. */
export const MOUNT_ID_LENGTH = 80

/** The least time between two of a text field's or a slider's events while
 * the person types or drags, in milliseconds; and between two renders of
 * one bundle. */
export const MOUNT_INTERVAL = 33

/** A frame a canvas is asked for: its laid-out size in whole points, the
 * device pixels a point, and the milliseconds since it first drew. */
export interface CanvasFrame {
  /** Its width, in points: what `draw` draws in. */
  width: number
  /** Its height, in points. */
  height: number
  /** Device pixels a point, up to 2. A 2D context is already scaled by it. */
  pixelRatio: number
  /** Milliseconds since this canvas first drew. */
  time: number
}

/** What the app asks a mount, as the second argument of the target's
 * renderer: to mount it, to render it for a new context, to run a control's
 * function, to draw a canvas's frame, or to take it down. */
export type MountSession =
  | { mount: string; op: 'mount' | 'context' | 'unmount' }
  | { mount: string; op: 'event'; handler: number; payload: unknown; seq: number }
  | { mount: string; op: 'tick'; canvas: number; tick: number; frame: CanvasFrame }

/** Why a mount's render failed, as it says it: each part cut at 2,000
 * characters. */
export interface MountError {
  /** What went wrong. */
  message: string
  /** Where, in the extension's code. */
  stack?: string
}

/** An answer or a push of a mount, as `readUpdate` reads it. A tree is still
 * text: the app reads it with the reader of the target's kind when it draws
 * it. */
export type MountUpdate =
  | { kind: 'render'; mount?: string; n: number; ack: number; tree: string }
  | { kind: 'ack'; mount?: string; ack: number }
  | { kind: 'error'; mount?: string; error: MountError }
  | { kind: 'handled'; handled: boolean; action: Action | null }
  | { kind: 'gone' }
  | { kind: 'done' }
  | { kind: 'plain'; value: unknown }
  | { kind: 'refused'; reason: Refusal }

/** A count of the protocol's: a whole number from `least`. */
function countOf(value: unknown, least: number): number | null {
  const number = numberOf(value)
  return number !== null && Number.isInteger(number) && number >= least ? number : null
}

const refused = (reason: Refusal): MountUpdate => ({ kind: 'refused', reason })

/** A mount's error, cut to its lengths. */
function errorOf(value: unknown): MountError {
  const raw = objectOf(value)
  const error: MountError = { message: clipped(raw.message, CAPS.text) || 'The render failed.' }
  const stack = clipped(raw.stack, CAPS.text)
  if (stack) error.stack = stack
  return error
}

/** A render's numbers and its tree's text; the tree is refused unread when
 * it is longer than a tree may be. */
function renderOf(raw: Record<string, unknown>, mount: string | undefined): MountUpdate {
  const n = countOf(raw.n, 1)
  const ack = countOf(raw.ack, 0)
  if (n === null || ack === null || typeof raw.tree !== 'string') return refused('unreadable')
  if (raw.tree.length > CAPS.bytes) return refused('too-large')
  return { kind: 'render', mount, n, ack, tree: raw.tree }
}

/**
 * An answer of a mount (to a `mount`, `context`, `event`, `tick` or
 * `unmount`) or a push through `MOUNT_PUSH`, read field by field. Anything
 * without `$mount: 1` is `plain`: the tree itself, from a bundle that holds
 * no mount (built before API 0.1.12, or one whose renderer answers a
 * hand-written tree), drawn as it is drawn today. A count that is not a
 * whole number, a mount id that is not one, or a tree longer than
 * `UI_CAPS.bytes` is `refused`. Whether an `n` rose and an `ack` is one the
 * app sent is the app's to check, against what it holds of that mount.
 * @param value - What the renderer answered, or the push's one argument.
 * @example
 * ```ts
 * import { readUpdate } from 'songstress/ui/reader'
 *
 * readUpdate({ $mount: 1, n: 1, ack: 0, tree: '{"type":"detail","children":[]}' })
 * // { kind: 'render', n: 1, ack: 0, tree: '{"type":"detail","children":[]}' }
 * readUpdate({ type: 'detail', children: [] }) // { kind: 'plain', value: … }: an older bundle's tree
 * ```
 */
export function readUpdate(value: unknown): MountUpdate {
  const raw = objectOf(value)
  if (raw.$mount !== 1) return { kind: 'plain', value }
  let mount: string | undefined
  if (raw.mount !== undefined) {
    mount = textOf(raw.mount)
    if (!mount || mount.length > MOUNT_ID_LENGTH) return refused('unreadable')
  }
  if (raw.error !== undefined) return { kind: 'error', mount, error: errorOf(raw.error) }
  if (typeof raw.handled === 'boolean') return { kind: 'handled', handled: raw.handled, action: actionOf(raw.action) }
  if (raw.gone === true) return { kind: 'gone' }
  if (raw.tree !== undefined) return renderOf(raw, mount)
  if (raw.ack !== undefined) {
    const ack = countOf(raw.ack, 0)
    return ack === null ? refused('unreadable') : { kind: 'ack', mount, ack }
  }
  return { kind: 'done' }
}

/**
 * What a control shows: what the person did, from the moment its event was
 * sent until the mount has handled that event (an `ack` at or above its
 * `seq`), and the tree's value from then on. So a tree that left the worker
 * before the person's last keystroke never takes a letter away, and a
 * handler that refuses a change still has the last word.
 * @param local - What the person did, or undefined when they have done nothing yet.
 * @param tree - The value the newest tree holds.
 * @param lastSent - The `seq` of the last event this control sent (0 for none).
 * @param ack - The newest `ack` the mount sent.
 * @example
 * ```ts
 * import { controlValue } from 'songstress/ui/reader'
 *
 * controlValue('abc', 'ab', 7, 6) // 'abc': event 7 is not handled yet
 * controlValue('abc', 'ab', 7, 7) // 'ab': handled, and the handler kept "ab"
 * ```
 */
export function controlValue<Value>(local: Value | undefined, tree: Value, lastSent: number, ack: number): Value {
  return local !== undefined && lastSent > ack ? local : tree
}

/** A target a renderer was registered for, as `songstress`'s host wrapper
 * hands it to the component runtime: its kind, its id, and the side of the
 * entry that registered it (`shared` for the `songstress` entry, which runs
 * on either). */
export interface UiTarget {
  kind: 'page' | 'panel' | 'status' | 'overlay'
  id: string
  side: 'server' | 'client' | 'shared'
}

/** The component runtime as the host wrapper finds it, under
 * Symbol.for('songstress.ui') on the global object, set by the module JSX
 * comes from: a bundle without JSX has none and takes the plain path. */
export interface UiRuntime {
  /** Whether a renderer's answer is an element of a component. */
  isElement(value: unknown): boolean
  /** Renders an element for its target: one pass with no session, a mount
   * with one (`mount` or `context`). */
  present(target: UiTarget, element: unknown, context: unknown, session: unknown): Promise<unknown>
  /** Answers a session that renders nothing anew: an event, a tick, an
   * unmount. */
  dispatch(target: UiTarget, session: unknown): Promise<unknown>
  /** songstress/testing's: renders what is waiting now, as the timer would. */
  flush(): void
  /** songstress/testing's: calls a mounted canvas's draw once, with a context of the test's own; false when this
   * copy holds no such canvas. */
  draw(mount: string, canvas: number, context: unknown, frame: CanvasFrame): boolean
}

/** Where the runtimes are, under one key: on the global object every copy announced (a test that resets its
 * modules, vi.resetModules, and imports its entry again holds two), and on each element the copy that made it,
 * which alone renders it (a component's hooks run only under the Preact of their own copy). A test reaches them
 * here too, never by an import of its own. */
export const UI_RUNTIME = Symbol.for('songstress.ui')

/** Every runtime announced, a copy each, in the order they were; none when what is there is no list (an older
 * SDK's single runtime), which a bundle without JSX never replaces. */
export const uiRuntimes = (): readonly UiRuntime[] => {
  const found = (globalThis as Record<symbol, unknown>)[UI_RUNTIME]
  return Array.isArray(found) ? (found as UiRuntime[]) : []
}

/** The runtime that made an element; undefined for anything else. */
export const madeBy = (value: unknown): UiRuntime | undefined =>
  value !== null && typeof value === 'object' ? (value as { [UI_RUNTIME]?: UiRuntime })[UI_RUNTIME] : undefined