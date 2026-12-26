// The runtime of an in-app view's code (`songstress/view`): it runs in the
// worker beside the view's document, and is the only way that code reaches
// the document. It batches the code's changes into patches, one a flush and
// a hundred flushes a second at most (under the frame's
// VIEW_CAPS.patchesPerSecond), each within the caps the frame holds them to
// as the frame counts them (viewOpChars); hands the code the frame's events; and draws a canvas when the
// frame asks for a frame of it, posting the bitmap back, as a component's
// canvas does (design-components 5.2). The channel is the worker's own
// messages: objects, which the sandbox's prelude (text alone) leaves to it.

import { SongstressError, type Disposable } from '../api/common'
import type { CanvasPointer } from '../ui/components/types'
import type { CanvasFrame } from '../ui/protocol'
import { readViewPatch, VIEW_CAPS, viewOpChars, type ViewEvent, type ViewFrameMessage, type ViewImage, type ViewPatchOp, type ViewStart, type ViewTheme, type ViewWorkerMessage } from '../ui/viewContract'
import { VIEW_PORT, VIEW_RUNTIME, VIEW_START, type ViewPort, type ViewRuntime } from './port'

/** One element's change: what of it becomes what. Left out, a part stays. */
export interface ViewChange {
  /** Its text (not on a field, a canvas or a style). */
  text?: string
  /** Its whole `class`. */
  class?: string
  /** Whether it is hidden. */
  hidden?: boolean
  /** A field's value; true or false checks a checkbox or a radio. */
  value?: string | number | boolean
  /** An `img`'s picture: a library cover or one of the package's own images,
   * which the app fetches; null for none. Never an address. */
  image?: ViewImage | null
}

/** Where the view is, as its code knows it: kept current by the frame's events. */
export interface ViewState {
  /** The view's id, as the manifest declares it. */
  view: string
  /** What it was opened with (`navigate`'s params). */
  params: Readonly<Record<string, string>>
  /** Its size, in points. */
  size: { width: number; height: number }
  /** The theme it is drawn in. */
  theme: ViewTheme
  /** Whether the person asks for less motion. */
  reducedMotion: boolean
  /** Whether it may draw on a canvas here (the web, and the Windows desktop). */
  canvas: boolean
}

/** How a canvas of the view's is drawn. */
export interface ViewCanvasOptions {
  /** `'2d'` (left out) or `'webgl2'`. */
  context?: '2d' | 'webgl2'
  /** `'decorative'` (left out): under reduced motion it draws only when it appears, after a patch and when its
   * size changes. `'essential'`: as if motion were not reduced. */
  motion?: 'decorative' | 'essential'
  /** Told the pointer over the canvas. */
  onPointer?: (pointer: CanvasPointer) => void
}

/** A view's canvas drawing function: told a context of the kind asked, already scaled to the frame's pixel ratio
 * for 2D, and the frame. The canvas is clear each time. */
export type ViewDraw = (context: never, frame: CanvasFrame) => void

/** The worker's globals the runtime uses: every worker has them, while the SDK compiles with ES2023 alone. */
interface Scope {
  postMessage?(message: unknown, transfer?: unknown[]): void
  addEventListener?(type: 'message', listener: (event: { data: unknown }) => void): void
  OffscreenCanvas?: new (width: number, height: number) => {
    width: number
    height: number
    getContext(kind: string): unknown
    transferToImageBitmap(): unknown
  }
  setTimeout(run: () => void, ms: number): unknown
  console: { error(...words: unknown[]): void }
}

const scope = globalThis as unknown as Scope

const port = (): ViewPort | undefined => (globalThis as { [VIEW_PORT]?: ViewPort })[VIEW_PORT]

function post(message: ViewWorkerMessage, transfer?: unknown[]): void {
  const test = port()
  if (test) test.post(message)
  else scope.postMessage?.(message, transfer ?? [])
}

const UNSTARTED: ViewState = {
  view: '',
  params: {},
  size: { width: 0, height: 0 },
  theme: { mode: 'dark', tokens: {} },
  reducedMotion: false,
  canvas: false,
}

let state: ViewState = UNSTARTED

// ── patches ──────────────────────────────────────────────────────────────────

const pending = new Map<string, ViewPatchOp>()
let flushWaits = false
let flushedAt = Number.NEGATIVE_INFINITY

/** Flushes a second at most: under the frame's `VIEW_CAPS.patchesPerSecond`, with room for a coarse clock. */
const FLUSHES_PER_SECOND = 100

/** The changes waiting that one patch holds, by the frame's own count (`viewOpChars`): the first ones, in
 * the order they were first changed, up to its caps. */
function takePatch(): ViewPatchOp[] {
  const ops: ViewPatchOp[] = []
  let chars = 0
  for (const [key, op] of pending) {
    const size = viewOpChars(op)
    if (ops.length === VIEW_CAPS.patchOps || chars + size > VIEW_CAPS.patchChars) break
    ops.push(op)
    chars += size
    pending.delete(key)
  }
  return ops
}

/** One flush is one patch (the frame counts patches): what does not fit waits for the next, the newest of each
 * part standing. */
function flush(): void {
  flushWaits = false
  flushedAt = Date.now()
  const ops = takePatch()
  if (ops.length > 0) post({ t: 'patch', ops })
  if (pending.size > 0) scheduleFlush()
  tellSent()
}

/** Those waiting for the code's changes to reach the frame (`sent`), told once none waits. */
const sentWaits: (() => void)[] = []

/** Whether anything of the code's changes waits to be sent: a patch, or a canvas message held for the pace. */
const unsent = (): boolean => flushWaits || pending.size > 0 || canvasTimer

function tellSent(): void {
  if (unsent()) return
  for (const told of sentWaits.splice(0)) told()
}

/** Resolves once every change the code made has gone to the frame (a test's frame waits on this, never a clock). */
function sent(): Promise<void> {
  return unsent() ? new Promise((resolve) => sentWaits.push(resolve)) : Promise.resolve()
}

/** Sends what waits once the code is done for now, no sooner than a flush's share of a second after the last. */
function scheduleFlush(): void {
  if (flushWaits) return
  flushWaits = true
  const gap = 1000 / FLUSHES_PER_SECOND - (Date.now() - flushedAt)
  if (gap > 0) scope.setTimeout(flush, gap)
  else void Promise.resolve().then(flush)
}

const FIELDS = ['text', 'class', 'hidden', 'value', 'image'] as const

/**
 * Changes one element of the view's document, by its id: its text, its class, whether it is hidden, a field's
 * value, or an `img`'s picture. Changes are sent together once the code is done for now, the newest of each
 * part standing; the frame leaves alone an element it does not have.
 * @param id - The element's `id`.
 * @param change - What of it changes.
 * @throws {SongstressError} `invalid`, and nothing of the change is sent, when the frame would refuse one of its
 * parts: an id over 200 characters, a text or a value over `VIEW_CAPS.textChars`, a class over
 * `VIEW_CAPS.classChars`, or a picture that is none.
 * @example
 * ```ts
 * import { on, update } from 'songstress/view'
 *
 * let count = 0
 * on('click', (event) => {
 *   if (event.id !== 'add') return
 *   count += 1
 *   update('count', { text: String(count) })
 *   update('reset', { hidden: false })
 * })
 * ```
 */
export function update(id: string, change: ViewChange): void {
  const ops = new Map<string, ViewPatchOp>()
  for (const field of FIELDS) {
    const value = change[field]
    if (value === undefined) continue
    const op = [id, field, value] as ViewPatchOp
    // The frame's own reading: a patch holding a change it refuses stops the code, and one too large to send
    // would wait for ever.
    const read = readViewPatch({ t: 'patch', ops: [op] })
    if (!read.ok) throw new SongstressError('invalid', `The view cannot change "${id}": ${read.why}.`)
    ops.set(`${id}\u0000${field}`, op)
  }
  for (const [key, op] of ops) pending.set(key, op)
  if (pending.size > 0) scheduleFlush()
}

// ── events ───────────────────────────────────────────────────────────────────

type EventOf<Type extends ViewEvent['type']> = Extract<ViewEvent, { type: Type }>
const listeners = new Map<string, Set<(event: ViewEvent) => void>>()

/**
 * Listens to what the person does in the view, and to what changes around it: `click`, `input`, `change`,
 * `submit`, `key`, `pointer` (on a canvas drawn with `onPointer`), `resize`, `theme`, `motion`, and `message`
 * (what the extension's client code posts with `ui.views.post`).
 * @param type - The kind of event.
 * @param listener - Told each one.
 * @returns What takes the listener away.
 * @example
 * ```ts
 * import { on, update } from 'songstress/view'
 *
 * on('message', (event) => {
 *   const { title } = event.data as { title: string | null }
 *   update('title', { text: title ?? 'Nothing playing' })
 * })
 * ```
 */
export function on<Type extends ViewEvent['type']>(type: Type, listener: (event: EventOf<Type>) => void): Disposable {
  const set = listeners.get(type) ?? new Set()
  listeners.set(type, set)
  const held = listener as (event: ViewEvent) => void
  set.add(held)
  return { dispose: () => void set.delete(held) }
}

/** Calls the code's own function: what it throws is logged, and the rest are called all the same. */
function safely(call: () => void): void {
  try {
    call()
  } catch (error) {
    scope.console.error(error)
  }
}

function told(event: ViewEvent): void {
  if (event.type === 'resize') state = { ...state, size: { width: event.width, height: event.height } }
  if (event.type === 'theme') state = { ...state, theme: event.theme }
  if (event.type === 'motion') state = { ...state, reducedMotion: event.reduced }
  if (event.type === 'pointer') {
    const onPointer = canvases.get(event.id)?.options.onPointer
    const pointer = pointerOf(event)
    if (onPointer) safely(() => onPointer(pointer))
  }
  for (const listener of [...(listeners.get(event.type) ?? [])]) safely(() => listener(event))
}

const pointerOf = ({ kind, x, y, buttons, pointer }: CanvasPointer): CanvasPointer => ({ kind, x, y, buttons, pointer })

// ── canvases ─────────────────────────────────────────────────────────────────

interface Drawn {
  draw: ViewDraw
  options: ViewCanvasOptions
  canvas?: ReturnType<typeof newCanvas>
  context?: unknown
  firstAt?: number
  throws: number
}

const canvases = new Map<string, Drawn>()

/** Canvas messages (`drawCanvas`, `dispose`) in any second, at most: under the frame's
 * `VIEW_CAPS.canvasMessagesPerSecond`, past which it stops the code, with room for a coarse clock. */
const CANVAS_MESSAGES_PER_SECOND = 16

/** When each canvas message of the last second went, the oldest first. */
const canvasSent: number[] = []
/** The canvases the frame was last told of, by id: the drawing each was named for. */
const framed = new Map<string, Drawn>()
let canvasTimer = false

/** What the frame is told next so that it holds the canvases the code draws (`canvases`): a canvas let go first,
 * so that it never holds more than the code draws (it draws no fifth), then one named or drawn again. Only where
 * the two differ: what the code named and let go of while the pace held it back is never told. */
function nextCanvasMessage(): ViewWorkerMessage | null {
  for (const id of framed.keys()) {
    if (canvases.has(id)) continue
    framed.delete(id)
    return { t: 'canvas', id, off: true }
  }
  for (const [id, drawn] of canvases) {
    if (framed.get(id) === drawn) continue
    framed.set(id, drawn)
    const { context = '2d', motion = 'decorative', onPointer } = drawn.options
    return { t: 'canvas', id, context, motion, pointer: onPointer !== undefined }
  }
  return null
}

const canvasDue = () => framed.size > canvases.size || [...canvases].some(([id, drawn]) => framed.get(id) !== drawn)

/** Tells the frame what changed of the canvases as the pace allows; the rest once a message of the last second
 * leaves it. */
function sendCanvases(): void {
  const now = Date.now()
  // A message leaves the second a second after it went (or at once, past a clock set back).
  for (let oldest = canvasSent[0]; oldest !== undefined && (now - oldest >= 1000 || now < oldest); oldest = canvasSent[0]) canvasSent.shift()
  while (canvasSent.length < CANVAS_MESSAGES_PER_SECOND) {
    const message = nextCanvasMessage()
    if (!message) return
    canvasSent.push(now)
    post(message)
  }
  if (canvasTimer || !canvasDue()) return
  canvasTimer = true
  scope.setTimeout(() => {
    canvasTimer = false
    sendCanvases()
    tellSent()
  }, Math.min(1000, Math.max(0, (canvasSent[0] ?? now) + 1000 - now)))
}

const CONTEXTS: readonly unknown[] = ['2d', 'webgl2']
const MOTIONS: readonly unknown[] = ['decorative', 'essential']

/** Why the frame would not draw a canvas: an id, a context or a motion it does not take (which stops the code), or
 * a canvas past the four it draws (which it never draws); null when it would. */
function canvasRefused(id: string, options: ViewCanvasOptions): SongstressError | null {
  if (typeof id !== 'string' || id.length === 0 || id.length > 200) return new SongstressError('invalid', 'A canvas’s id is a text of 1 to 200 characters.')
  if (!CONTEXTS.includes(options.context ?? '2d')) return new SongstressError('invalid', `A canvas’s context is '2d' or 'webgl2', not ${String(options.context)}.`)
  if (!MOTIONS.includes(options.motion ?? 'decorative')) return new SongstressError('invalid', `A canvas’s motion is 'decorative' or 'essential', not ${String(options.motion)}.`)
  if (!canvases.has(id) && canvases.size >= VIEW_CAPS.canvases) {
    return new SongstressError('limit-exceeded', `A view draws on ${VIEW_CAPS.canvases} canvases at most: dispose of one first.`)
  }
  return null
}

function newCanvas(width: number, height: number) {
  const Canvas = scope.OffscreenCanvas
  return Canvas ? new Canvas(width, height) : undefined
}

/**
 * Draws on one of the view's `<canvas>` elements, by its id: `draw` is called for each frame the frame asks
 * (at most 60 a second, none while the view is out of sight), and what it draws goes back as a bitmap. The
 * canvas is clear each time: draw the whole picture. Drawing a canvas again replaces its drawing; naming canvases
 * and letting them go is paced for the frame (the newest of each standing), never refused for its pace.
 * @param id - The canvas element's `id`.
 * @param draw - Draws one frame.
 * @param options - Its context, its motion, and a pointer listener.
 * @returns What stops the drawing.
 * @throws {SongstressError} `invalid` for an id that is not 1 to 200 characters, or a context or a motion that is
 * none of these; `limit-exceeded` for a fifth canvas while four are drawn (`VIEW_CAPS.canvases`).
 * @example
 * ```ts
 * import { drawCanvas } from 'songstress/view'
 *
 * drawCanvas('scope', (context: { fillStyle: string; fillRect(x: number, y: number, w: number, h: number): void }, frame) => {
 *   context.fillStyle = '#e50043'
 *   context.fillRect(0, frame.height / 2, (frame.time / 10) % frame.width, 4)
 * })
 * ```
 */
export function drawCanvas<Context>(id: string, draw: (context: Context, frame: CanvasFrame) => void, options: ViewCanvasOptions = {}): Disposable {
  const refused = canvasRefused(id, options)
  if (refused) throw refused
  const drawn: Drawn = { draw: draw as ViewDraw, options, throws: 0 }
  canvases.set(id, drawn)
  sendCanvases()
  return {
    // Only its own drawing: a canvas drawn again since is the newer call's.
    dispose: () => {
      if (canvases.get(id) !== drawn) return
      canvases.delete(id)
      sendCanvases()
    },
  }
}

/** The context of one canvas, made again when its size changes. */
function contextOf(drawn: Drawn, width: number, height: number): unknown {
  if (!drawn.canvas || drawn.canvas.width !== width || drawn.canvas.height !== height) {
    drawn.canvas = newCanvas(width, height)
    drawn.context = drawn.canvas?.getContext(drawn.options.context ?? '2d') ?? undefined
  }
  return drawn.context
}

/** A frame's pixel ratio: the one asked, between 0.1 and 2, and lower still where the canvas it makes would be past
 * the frame's caps (`VIEW_CAPS.canvasSide`, `canvasPixels`), whose frames the frame lets go undrawn. Each side
 * rounded, the canvas stays within the side and within the frame's own room for rounding past the pixels
 * (`canvasPixels + 2 * canvasSide + 1`): two sides at most half a pixel over add at most a side and a quarter. */
function ratioOf(width: number, height: number, asked: number): number {
  const ratio = Math.min(Math.max(asked, 0.1), 2)
  const wide = Math.max(1, width * ratio)
  const high = Math.max(1, height * ratio)
  return ratio * Math.min(1, VIEW_CAPS.canvasSide / wide, VIEW_CAPS.canvasSide / high, Math.sqrt(VIEW_CAPS.canvasPixels / (wide * high)))
}

function ticked(id: string, tick: number, asked: { width: number; height: number; pixelRatio: number }): void {
  const drawn = canvases.get(id)
  // A size that is no finite number is no frame: past the clamps it would be NaN, and make a canvas each tick.
  if (!drawn || drawn.throws >= 3 || ![asked.width, asked.height, asked.pixelRatio].every(Number.isFinite)) return
  const ratio = ratioOf(asked.width, asked.height, asked.pixelRatio)
  const context = contextOf(drawn, Math.max(1, Math.round(asked.width * ratio)), Math.max(1, Math.round(asked.height * ratio)))
  if (!context || !drawn.canvas) return
  drawn.firstAt ??= Date.now()
  const frame: CanvasFrame = { width: asked.width, height: asked.height, pixelRatio: ratio, time: Date.now() - drawn.firstAt }
  try {
    ;(context as { setTransform?: (...args: number[]) => void }).setTransform?.(ratio, 0, 0, ratio, 0, 0)
    drawn.draw(context as never, frame)
    drawn.throws = 0
  } catch (error) {
    drawn.throws += 1
    scope.console.error(drawn.throws >= 3 ? `The canvas "${id}" threw three times in a row and is drawn no more.` : '', error)
    return
  }
  const bitmap = drawn.canvas.transferToImageBitmap()
  post({ t: 'frame', canvas: id, tick, bitmap }, [bitmap])
}

// ── the frame's messages ─────────────────────────────────────────────────────

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null

/** One message of the frame's, read: anything that is not one is let go. */
function receive(message: unknown): void {
  if (!isRecord(message)) return
  const { t } = message as Partial<ViewFrameMessage>
  if (t === 'view') {
    const { view, params, size, theme, reducedMotion, canvas } = message as unknown as ViewStart
    state = { view, params: { ...params }, size: { ...size }, theme, reducedMotion: reducedMotion === true, canvas: canvas === true }
  } else if (t === 'event' && isRecord(message.event)) {
    told(message.event as unknown as ViewEvent)
  } else if (t === 'tick' && typeof message.canvas === 'string' && isRecord(message.frame)) {
    ticked(message.canvas, Number(message.tick), message.frame as { width: number; height: number; pixelRatio: number })
  }
}

/**
 * Where the view is: its id, what it was opened with, its size, its theme, whether the person asks for less
 * motion and whether it may draw on a canvas here, as the frame last said.
 * @example
 * ```ts
 * import { update, viewState } from 'songstress/view'
 *
 * const { size, reducedMotion } = viewState()
 * update('note', { text: `${size.width} by ${size.height}${reducedMotion ? ', still' : ''}` })
 * ```
 */
export function viewState(): ViewState {
  return { ...state, params: { ...state.params }, size: { ...state.size } }
}

/** Everything the code set up, forgotten: a test opens another view. */
function reset(): void {
  listeners.clear()
  canvases.clear()
  framed.clear()
  canvasSent.length = 0
  canvasTimer = false
  pending.clear()
  // A flush the last frame waited for may never run (a test clears its timers): the next frame's waits for none.
  flushWaits = false
  flushedAt = Number.NEGATIVE_INFINITY
  state = UNSTARTED
  // What the last frame waited for is gone with it.
  tellSent()
}

// Heard from the first, so the frame's start is never missed: a statement of the module the code imports.
const runtime: ViewRuntime = { receive, reset, sent }
;(globalThis as { [VIEW_RUNTIME]?: ViewRuntime })[VIEW_RUNTIME] = runtime
// Where the view is, before the code's first statement reads it: the frame's message says the same again, later.
receive((globalThis as { [VIEW_START]?: unknown })[VIEW_START])
const testPort = port()
if (testPort) testPort.attach(receive)
else scope.addEventListener?.('message', (event) => receive(event.data))
