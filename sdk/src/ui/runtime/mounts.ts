import { SongstressError } from '../../api/common'
import { UI_CAPS } from '../caps'
import { MOUNT_ID_LENGTH, MOUNT_LIMIT, MOUNT_PUSH, type CanvasFrame, type MountSession, type UiTarget } from '../protocol'
import { callHost } from './bridge'
import { sandbox } from './globals'
import { toChild } from './children'
import { createDocument, type UiDocument } from './document'
import { Component, createElement, render } from './preact'
import { handlerAt, newHandlerIds, OverCap, readDocument, shape, type HandlerIds, type HandlerPlace, type ReadBack } from './readback'
import { arm, effectsWaiting, flushNow, holdingRenders, onFlush, renderPending, runEffects } from './schedule'
import { unnamedRowLines } from './unnamed'

// The targets a bundle's client code holds mounted while an app shows them
// (design 4.7 to 4.10): each a Preact root of its own in a document of its
// own, read back after every commit and handed to the app, in the answer to
// a `mount` or a `context`, or pushed through the bridge's own member. And
// the one pass: the server's render, and a client's answer to an ask that
// comes with no session.

/** A render that sets state as it renders settles within this many passes. */
const SETTLE = 25

/** The longest text of an error a mount hands the app. */
const ERROR_LENGTH = 2000

/** What the root boundary tells of a render that threw. */
interface Holder {
  failure: unknown
}

/** A mount: one target an app shows. */
interface Mount extends Holder {
  readonly id: string
  readonly target: UiTarget
  document: UiDocument
  ids: HandlerIds
  table: Map<number, HandlerPlace>
  /** The render number: the trees handed over. */
  n: number
  /** The seq of the last event handled. */
  ack: number
  /** What was handed over last: its text and its ack. */
  sent: { text: string; ack: number }
  /** Taken down by a render that threw, until its next `context`. */
  failed: boolean
  /** The cap the last read-back was over, said once. */
  over: OverCap['cap'] | null
  /** The vocabulary the app draws. */
  ui: number
  /** What was said once in the log. */
  said: Set<string>
  /** A push is on its way; the newest that waits for it. */
  pushing: boolean
  waiting: Record<string, unknown> | null
}

const mounts = new Map<string, Mount>()

/** What a mount asks of the canvas runtime (runtime/canvas.ts). */
export interface Canvases {
  tick(mount: string, table: ReadonlyMap<number, HandlerPlace>, asked: { canvas: number; tick: number; frame: CanvasFrame }): void
  rendered(mount: string, table: ReadonlyMap<number, HandlerPlace>): void
  dropCanvases(mount: string): void
}

/** The canvas runtime, once a bundle draws a Canvas: the module Canvas comes
 * from hands it over, so a bundle that draws none carries none of it. */
let canvases: Canvases | null = null

export function installCanvases(runtime: Canvases): void {
  canvases = runtime
}

/** Catches what a render under it throws: the mount fails, and the app
 * keeps its last good tree. The one class of the runtime. */
class Root extends Component {
  componentDidCatch(error: unknown): void {
    ;(this.props.holder as Holder).failure = error ?? new Error('a render threw')
    this.setState({ failed: true })
  }

  render(): unknown {
    return this.state?.failed ? null : this.props.children
  }
}

const rootOf = (holder: Holder, answer: unknown) => createElement(Root, { holder }, toChild(answer))

/** A mount's error, as the app is handed it. */
function errorOf(error: unknown): { message: string; stack?: string } {
  const cut = (text: string) => Array.from(text).slice(0, ERROR_LENGTH).join('')
  const message = cut(error instanceof Error ? error.message : String(error)) || 'a render threw'
  const stack = error instanceof Error && typeof error.stack === 'string' ? cut(error.stack) : ''
  return stack ? { message, stack } : { message }
}

/** Says `text` once for `mount` (or a one pass's target). */
function sayOnce(said: Set<string>, level: 'info' | 'warn', id: string, text: string): void {
  const line = `${id}: ${text}`
  if (said.has(line)) return
  said.add(line)
  sandbox.console[level](`${id}: ${text}`)
}

const OVER: Record<OverCap['cap'], string> = {
  nodes: `the tree has more than ${UI_CAPS.nodes} nodes`,
  depth: `the tree is more than ${UI_CAPS.depth} lists deep`,
  handlers: `the tree has more than ${UI_CAPS.handlers} functions`,
  bytes: `the tree is more than ${UI_CAPS.bytes} characters of JSON`,
  canvases: `the tree has more than ${UI_CAPS.canvases} canvases`,
}

/** What the log says of a tree the reader of this app will draw only in part. */
function sayWhatIsLeftOut(said: Set<string>, id: string, read: ReadBack, ui: number): void {
  if (read.newer && ui < 3) sayOnce(said, 'info', id, `this app draws vocabulary ${ui}: what is newer shows as "needs a newer app" there`)
  if (read.droppedElement) sayOnce(said, 'warn', id, 'an element inside a plain object is not drawn: make its parent a component')
  for (const line of unnamedRowLines(read.nodes)) sayOnce(said, 'warn', id, line)
}

/** The app's vocabulary, from the render context. */
function uiOf(context: unknown): number {
  const ui = (context as { client?: { ui?: unknown } } | null)?.client?.ui
  return typeof ui === 'number' ? ui : 3
}

/** The renders Preact asked for, until they settle. */
function settle(): void {
  for (let pass = 0; pass < SETTLE && renderPending(); pass++);
}

/** A mount's tree, read back and held to the caps: its text, or the cap it
 * is over; null when extension code the reading runs threw (a value's own
 * `toJSON`, a getter), which is the mount's failure, as a render's throw is. */
function readMount(mount: Mount): { text: string; read: ReadBack } | OverCap | null {
  try {
    const read = readDocument(mount.document, mount.ids, 'handle', true)
    const text = JSON.stringify(shape(mount.target.kind, read.nodes, mount.document)) ?? 'null'
    if (text.length > UI_CAPS.bytes) return new OverCap('bytes')
    return { text, read }
  } catch (error) {
    if (error instanceof OverCap) return error
    mount.failure = error
    return null
  }
}

/** Hands the app an update through the bridge: one at a time for a mount,
 * and only the newest waits. A tree that waits is never let go for an ack
 * alone: the ack goes with it (the tree was taken as sent, so it would not
 * be sent again until it changed). */
function push(mount: Mount, update: Record<string, unknown>): void {
  if (mount.pushing) {
    const held = mount.waiting
    mount.waiting = held && 'tree' in held && !('tree' in update) && !('error' in update) ? { ...held, ...update } : update
    return
  }
  mount.pushing = true
  callHost(MOUNT_PUSH, [{ $mount: 1, mount: mount.id, ...update }])
    .catch((error: unknown) => sandbox.console.warn(`${mount.target.id}: a push did not reach the app: ${errorOf(error).message}`))
    .finally(() => {
      mount.pushing = false
      const next = mount.waiting
      mount.waiting = null
      if (next && mounts.get(mount.id) === mount) push(mount, next)
    })
}

/** Takes a mount's tree down after a render threw: its effects are cleaned
 * up at the next flush, and its next `context` renders it afresh. */
function takeDown(mount: Mount): { message: string; stack?: string } {
  const error = errorOf(mount.failure)
  sandbox.console.error(`${mount.target.id}: ${error.stack ?? error.message}`)
  mount.failure = null
  mount.failed = true
  try {
    render(null, mount.document.root)
  } catch {
    // A tree whose own unmount throws is gone all the same.
  }
  arm()
  return error
}

/** What a flush hands the app of one mount: its newer tree, its ack alone,
 * or its error. */
function post(mount: Mount): void {
  if (mount.failed) return
  if (mount.failure !== null) return push(mount, { error: takeDown(mount) })
  if (mount.document.dirty) {
    mount.document.dirty = false
    const read = readMount(mount)
    // One mount's tree that cannot be read takes that mount down; the flush goes on for the others.
    if (read === null) return push(mount, { error: takeDown(mount) })
    if (read instanceof OverCap) {
      if (mount.over !== read.cap) sandbox.console.warn(`${mount.target.id}: ${OVER[read.cap]}; the last one stays`)
      mount.over = read.cap
    } else {
      mount.over = null
      mount.table = read.read.table
      canvases?.rendered(mount.id, mount.table)
      sayWhatIsLeftOut(mount.said, mount.target.id, read.read, mount.ui)
      if (read.text !== mount.sent.text) {
        mount.n += 1
        mount.sent = { text: read.text, ack: mount.ack }
        return push(mount, { n: mount.n, ack: mount.ack, tree: read.text })
      }
    }
  }
  if (mount.ack > mount.sent.ack) {
    mount.sent = { ...mount.sent, ack: mount.ack }
    push(mount, { ack: mount.ack })
  }
}

onFlush(() => {
  for (const mount of mounts.values()) post(mount)
})

/** A session the app sent, read: null when it is none. */
function sessionOf(value: unknown): MountSession | null {
  if (value === null || typeof value !== 'object') return null
  const raw = value as Record<string, unknown>
  const mount = raw.mount
  if (typeof mount !== 'string' || mount === '' || mount.length > MOUNT_ID_LENGTH) return null
  const whole = (part: unknown, least: number) => typeof part === 'number' && Number.isSafeInteger(part) && part >= least
  switch (raw.op) {
    case 'mount':
    case 'context':
    case 'unmount':
      return { mount, op: raw.op }
    case 'event':
      return whole(raw.handler, 1) && whole(raw.seq, 0) ? { mount, op: 'event', handler: raw.handler as number, payload: raw.payload, seq: raw.seq as number } : null
    case 'tick':
      return whole(raw.canvas, 1) && whole(raw.tick, 1) && raw.frame !== null && typeof raw.frame === 'object'
        ? { mount, op: 'tick', canvas: raw.canvas as number, tick: raw.tick as number, frame: raw.frame as Extract<MountSession, { op: 'tick' }>['frame'] }
        : null
    default:
      return null
  }
}

const sameTarget = (mount: Mount, target: UiTarget) => mount.target.kind === target.kind && mount.target.id === target.id

/** A new mount, or one remade in place of `held`, taken down by a render that
 * threw: its numbers go on rising. The app keeps the last good tree, so an
 * event from it names an old handler id, which must stay stale; and its
 * events stay acknowledged. */
function newMount(id: string, target: UiTarget, held?: Mount): Mount {
  const ids = newHandlerIds()
  ids.next = held?.ids.next ?? 0
  const ack = held?.ack ?? 0
  return {
    id,
    target,
    document: createDocument(),
    ids,
    table: new Map(),
    n: held?.n ?? 0,
    ack,
    sent: { text: '', ack },
    failure: null,
    failed: false,
    over: null,
    ui: 3,
    said: new Set(),
    pushing: false,
    waiting: null,
  }
}

/** The mount a `mount` or a `context` renders: the one the app holds, or a
 * new one; an error when it is another target's or one too many. */
function mountFor(session: MountSession, target: UiTarget): Mount | string {
  const held = mounts.get(session.mount)
  if (held && !sameTarget(held, target)) return 'that mount is another target’s'
  if (held && !held.failed) return held
  if (!held && mounts.size >= MOUNT_LIMIT) return `a bundle holds at most ${MOUNT_LIMIT} mounts: the app stops showing one first`
  // A mount taken down by a render that threw renders afresh, with first values.
  const mount = newMount(session.mount, target, held)
  mounts.set(mount.id, mount)
  return mount
}

/** Renders an element into its mount and answers the tree: the answer to a
 * `mount` or a `context`. */
function mountAnswer(mount: Mount, element: unknown, context: unknown): Record<string, unknown> {
  mount.ui = uiOf(context)
  try {
    render(rootOf(mount, element), mount.document.root)
    settle()
  } catch (error) {
    mount.failure = error
  }
  if (mount.failure !== null) return { $mount: 1, error: takeDown(mount) }
  mount.document.dirty = false
  const read = readMount(mount)
  // The effects of this render run once its tree is handed over: at the next flush.
  if (effectsWaiting()) arm()
  if (read === null) return { $mount: 1, error: takeDown(mount) }
  if (read instanceof OverCap) {
    sandbox.console.warn(`${mount.target.id}: ${OVER[read.cap]}${mount.n === 0 ? '' : '; the last one stays'}`)
    if (mount.n > 0) return { $mount: 1, ack: mount.ack }
    mount.failure = new Error(OVER[read.cap])
    return { $mount: 1, error: takeDown(mount) }
  }
  mount.over = null
  mount.table = read.read.table
  canvases?.rendered(mount.id, mount.table)
  sayWhatIsLeftOut(mount.said, mount.target.id, read.read, mount.ui)
  mount.n += 1
  mount.sent = { text: read.text, ack: mount.ack }
  return { $mount: 1, n: mount.n, ack: mount.ack, tree: read.text }
}

/** What the log has said of one-pass targets. */
const SAID_ONCE = new Set<string>()

/** The side a one pass renders for: `shared` code asks the host. */
async function sideOf(target: UiTarget): Promise<'server' | 'client'> {
  if (target.side !== 'shared') return target.side
  const info = (await callHost('host.info', [])) as { side?: unknown } | null
  return info?.side === 'server' ? 'server' : 'client'
}

/**
 * One pass (design 4.10): rendered into a document of its own with the
 * scheduler held, no effect ever run (each holds its first value), read back
 * and shaped. A function in the tree is refused on the server
 * (`not-available`) and left out on a client.
 */
async function once(target: UiTarget, element: unknown, context: unknown): Promise<unknown> {
  const document = createDocument()
  const holder: Holder = { failure: null }
  let read: ReadBack
  let tree: unknown
  try {
    holdingRenders(() => {
      render(rootOf(holder, element), document.root)
      settle()
    })
    if (holder.failure !== null) throw holder.failure
    read = readDocument(document, newHandlerIds(), 'strip', false)
    tree = shape(target.kind, read.nodes, document)
  } finally {
    holdingRenders(() => render(null, document.root))
    // The pass is unmounted, so its effects never run: the queue is flushed
    // now (or with the mounts' next flush, if a mount's effects wait in it).
    if (effectsWaiting()) {
      if (mounts.size === 0) runEffects()
      else arm()
    }
    if (mounts.size > 0) arm()
  }
  if (read.stripped > 0) {
    if ((await sideOf(target)) === 'server') {
      throw new SongstressError('not-available', 'a function runs only in client code: on the server, give each handler (onPress, onChange and the rest) an action')
    }
    sayOnce(SAID_ONCE, 'warn', target.id, 'a function runs only in a mounted target: this answer leaves it out')
  }
  sayWhatIsLeftOut(SAID_ONCE, target.id, read, uiOf(context))
  return tree
}

/** Renders an element for its target: one pass with no session; a mount,
 * or a mount's new context, with one. */
export async function present(target: UiTarget, element: unknown, context: unknown, session: unknown): Promise<unknown> {
  if (session === undefined || session === null) return once(target, element, context)
  const read = sessionOf(session)
  if (!read || (read.op !== 'mount' && read.op !== 'context')) return { $mount: 1, error: { message: 'the session is not one this runtime reads' } }
  const mount = mountFor(read, target)
  if (typeof mount === 'string') return { $mount: 1, error: { message: mount } }
  return mountAnswer(mount, element, context)
}

/** Takes a mount down: every effect cleaned up before it answers. */
function unmount(mount: Mount): void {
  mounts.delete(mount.id)
  canvases?.dropCanvases(mount.id)
  try {
    if (!mount.failed) render(null, mount.document.root)
  } catch (error) {
    sandbox.console.error(`${mount.target.id}: a clean-up failed: ${errorOf(error).message}`)
  }
  flushNow()
}

/** Runs a control's function: `handled` false for a stale id; an error it
 * throws is logged and the mount lives on. The event is acknowledged (the
 * app shows the person's own value until a push carries `ack` at least its
 * `seq`) when its function has settled, since an async one that sets state
 * after an `await` is the tree's word only then; a stale id's at once. */
async function event(mount: Mount, session: Extract<MountSession, { op: 'event' }>): Promise<Record<string, unknown>> {
  const run = mount.failed ? undefined : handlerAt(mount.table, session.handler)
  try {
    if (!run) return { $mount: 1, handled: false }
    const answer = await run(session.payload)
    const isAction = answer !== null && typeof answer === 'object' && typeof (answer as { type?: unknown }).type === 'string'
    return isAction ? { $mount: 1, handled: true, action: answer } : { $mount: 1, handled: true }
  } catch (error) {
    const said = errorOf(error)
    sandbox.console.error(`${mount.target.id}: a handler failed: ${said.stack ?? said.message}`)
    return { $mount: 1, handled: true }
  } finally {
    if (session.seq > 0) {
      mount.ack = Math.max(mount.ack, session.seq)
      arm()
    }
  }
}

/** Answers a session that renders nothing anew: an event, a tick, an
 * unmount. A mount this bundle does not hold is `gone`. */
export async function dispatch(target: UiTarget, session: unknown): Promise<unknown> {
  const read = sessionOf(session)
  const mount = read ? mounts.get(read.mount) : undefined
  if (!read || !mount || !sameTarget(mount, target)) return { $mount: 1, gone: true }
  if (read.op === 'event') return event(mount, read)
  if (read.op === 'tick' && !mount.failed) canvases?.tick(mount.id, mount.table, read)
  if (read.op === 'unmount') unmount(mount)
  return { $mount: 1 }
}

/** songstress/testing's `draw`: a canvas's `draw`, called once with a context of the test's own; false when
 * this copy holds no such canvas (what the draw throws is the test's to see). */
export function drawCanvas(mountId: string, canvas: number, context: unknown, frame: CanvasFrame): boolean {
  const mount = mounts.get(mountId)
  const place = mount?.table.get(canvas)
  const draw = mount && place?.path.join('.') === 'draw' ? handlerAt(mount.table, canvas) : undefined
  if (!draw) return false
  ;(draw as (context: unknown, frame: CanvasFrame) => void)(context, frame)
  return true
}
