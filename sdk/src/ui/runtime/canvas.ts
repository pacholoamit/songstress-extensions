import { UI_CAPS } from '../caps'
import type { CanvasFrame } from '../protocol'
import { attached } from './document'
import { sandbox, type WorkerCanvas } from './globals'
import { handlerAt, type HandlerPlace } from './readback'

// A canvas in the extension's worker (design section 5). The app keeps the
// clock: it sends a tick for each frame it wants; the runtime keeps one
// canvas of its own for the node (made again when the size changes), calls
// the node's `draw` with its context and the frame, and posts the frame back
// as a bitmap, on the worker's own post (never through the text bridge). A
// `draw` that throws, or a frame that cannot be handed over (a lost context,
// a post that throws), is logged and posts nothing; after three in a row the
// draw is called no more until the target renders again.

/** The largest side of a frame, in device pixels: 1,080 points at 2 pixels a point. */
const MAX_PIXELS = 2160

/** Throws in a row after which a draw is called no more until the next render. */
const STOPS_AFTER = 3

/** One canvas node's canvas, as the worker keeps it; with no context, a
 * canvas this app cannot draw (kept, so a tick makes nothing again until the
 * size or the kind changes). */
interface Painter {
  canvas: WorkerCanvas | null
  context: unknown | null
  kind: '2d' | 'webgl2'
  width: number
  height: number
  ratio: number
  /** When it first drew: its frames' `time` counts from there, across sizes. */
  first: number
  throws: number
}

/** Each mount's canvases, by their draw handler's id. */
const PAINTERS = new Map<string, Map<number, Painter>>()

/** What the log has said once, by mount. */
const SAID = new Set<string>()

function sayOnce(mount: string, text: string): void {
  const line = `${mount}: ${text}`
  if (SAID.has(line)) return
  SAID.add(line)
  sandbox.console.warn(line)
}

/** A frame as the app asked for it: whole points within the caps, a ratio up to 2; null when it is none. */
function frameOf(value: CanvasFrame): CanvasFrame | null {
  const side = (points: unknown) => typeof points === 'number' && Number.isInteger(points) && points >= 1 && points <= UI_CAPS.canvasSide
  const ratio = value.pixelRatio
  if (!side(value.width) || !side(value.height) || typeof ratio !== 'number' || !(ratio > 0 && ratio <= 2)) return null
  return { width: value.width, height: value.height, pixelRatio: ratio, time: 0 }
}

/** The canvas a node draws on now: kept while its size and kind hold, made again when either changes. */
function painterFor(mount: string, id: number, kind: '2d' | 'webgl2', frame: CanvasFrame): Painter | null {
  const make = sandbox.OffscreenCanvas
  if (!make) {
    sayOnce(mount, 'this app’s worker has no OffscreenCanvas: a canvas draws nothing here')
    return null
  }
  const painters = PAINTERS.get(mount) ?? new Map<number, Painter>()
  PAINTERS.set(mount, painters)
  const held = painters.get(id)
  const same = held && held.kind === kind && held.width === frame.width && held.height === frame.height && held.ratio === frame.pixelRatio
  if (same) return held.context ? held : null
  const pixels = (points: number) => Math.min(MAX_PIXELS, Math.ceil(points * frame.pixelRatio))
  const canvas = new make(pixels(frame.width), pixels(frame.height))
  const context = canvas.getContext(kind) ?? null
  if (!context) sayOnce(mount, `this app cannot make a ${kind} context: the canvas draws nothing here`)
  const painter: Painter = { canvas, context, kind, width: frame.width, height: frame.height, ratio: frame.pixelRatio, first: held?.first ?? Date.now(), throws: held?.throws ?? 0 }
  painters.set(id, painter)
  return context ? painter : null
}

/** Lets a bitmap go: a frame that is not posted is closed, as the app closes one it cannot show. */
const closed = (bitmap: unknown) => (bitmap as { close?: () => void } | undefined)?.close?.()

/** Draws one frame of the canvas whose draw handler is `id`, and posts it to the app. */
export function tick(mount: string, table: ReadonlyMap<number, HandlerPlace>, asked: { canvas: number; tick: number; frame: CanvasFrame }): void {
  const place = table.get(asked.canvas)
  const draw = handlerAt(table, asked.canvas)
  const frame = frameOf(asked.frame)
  if (!place || !draw || place.path.join('.') !== 'draw' || !attached(place.node) || !frame) return
  const kind = place.node.p?.context === 'webgl2' ? 'webgl2' : '2d'
  const painter = painterFor(mount, asked.canvas, kind, frame)
  if (!painter || painter.throws >= STOPS_AFTER) return
  if (kind === '2d') (painter.context as { setTransform(a: number, b: number, c: number, d: number, e: number, f: number): void }).setTransform(frame.pixelRatio, 0, 0, frame.pixelRatio, 0, 0)
  let bitmap: unknown
  try {
    ;(draw as (context: unknown, frame: CanvasFrame) => void)(painter.context, { ...frame, time: Date.now() - painter.first })
    // A lost context throws here, and a frame the worker cannot post in its post: the frame failed all the same.
    bitmap = painter.canvas?.transferToImageBitmap()
    sandbox.postMessage?.({ t: 'frame', mount, canvas: asked.canvas, tick: asked.tick, bitmap }, [bitmap])
    painter.throws = 0
  } catch (error) {
    failed(mount, painter, bitmap, error)
  }
}

/** A frame that failed, in its draw or on its way to the app: its bitmap, or what the draw left on the canvas, is
 * let go, so the next draw starts on a clear canvas; after three in a row the draw is called no more. */
function failed(mount: string, painter: Painter, bitmap: unknown, error: unknown): void {
  try {
    closed(bitmap ?? painter.canvas?.transferToImageBitmap())
  } catch {
    // A canvas that cannot hand over a bitmap (its context lost) holds none to let go.
  }
  painter.throws += 1
  sandbox.console.error(`${mount}: a canvas's draw failed: ${error instanceof Error ? error.message : String(error)}`)
  if (painter.throws >= STOPS_AFTER) sandbox.console.warn(`${mount}: a canvas's draw failed ${STOPS_AFTER} times in a row: it is called no more until the target renders again`)
}

/** After a render: a canvas whose node is gone is dropped, and a draw that was stopped is called again. */
export function rendered(mount: string, table: ReadonlyMap<number, HandlerPlace>): void {
  const painters = PAINTERS.get(mount)
  if (!painters) return
  for (const [id, painter] of painters) {
    if (!table.has(id)) painters.delete(id)
    else painter.throws = 0
  }
}

/** A mount's canvases go with it. */
export function dropCanvases(mount: string): void {
  PAINTERS.delete(mount)
}
