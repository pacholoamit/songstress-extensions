// An in-app view held as the app's frame holds one, for a test: the view's
// code (`songstress/view`) is handed the frame's start and the person's
// events, and its patches are applied to the elements of its markup by id,
// read as the frame reads them (`readViewPatch`). Nothing is drawn: a test
// reads what each element became.

import { SongstressError, type Disposable } from '../api/common'
import { utf8Length } from '../manifest/scan'
import type { CanvasFrame } from '../ui/protocol'
import { readViewPatch, VIEW_CAPS, type ViewEvent, type ViewImage, type ViewPatchOp, type ViewTheme, type ViewWorkerMessage } from '../ui/viewContract'
import { VIEW_PORT, VIEW_RUNTIME, type ViewRuntime } from '../view/port'
import { goneSet, waitFor } from './until'

/** One element of the view's markup, as its code's patches left it. */
export interface ViewElement {
  /** Its text, when a patch set it. */
  readonly text?: string
  /** Its class, when a patch set it. */
  readonly class?: string
  /** Whether it is hidden, when a patch said. */
  readonly hidden?: boolean
  /** A field's value, when a patch set it. */
  readonly value?: string | number | boolean
  /** An `img`'s picture, when a patch set it. */
  readonly image?: ViewImage | null
}

/** How a test opens a view. */
export interface OpenViewOptions {
  /** The view's HTML (in a test, its file read as text: Vite's `?raw` import of it): the elements a patch may change
   * are those with an id. */
  html: string
  /** Its id, as the manifest declares it. Left out, "view". */
  view?: string
  params?: Record<string, string>
  size?: { width: number; height: number }
  theme?: ViewTheme
  reducedMotion?: boolean
  /** Whether it may draw on a canvas. Left out, true. */
  canvas?: boolean
}

/** A view held as the app's frame holds it. */
export interface OpenedView {
  /** An element of the markup by its id, as the code's patches left it; it throws for an id the markup does not have.
   * @param id - The element's id.
   * @example
   * ```ts
   * import { openView } from 'songstress/testing'
   *
   * declare const code: string // the path of the view's code
   *
   * const view = openView({ html: '<p id="count">0</p>' })
   * await import(code)
   * console.log(view.element('count').text)
   * ```
   */
  element(id: string): ViewElement
  /** Every patch the code sent, in order. */
  readonly patches: readonly (readonly ViewPatchOp[])[]
  /** The canvases the code draws on, by id. */
  readonly canvases: readonly string[]
  /** Clicks an element, as the frame tells it. Resolves once what the code changed of it has been applied, at the
   * frame's own pace: by the view's runtime's word that nothing waits to be sent, never by a clock of the test's (so
   * it settles under fake timers too). `type`, `send` and `draw` resolve so, and so does client code's
   * `ui.views.post` to an open view (API 0.1.18).
   * @param id - The element's id.
   * @example
   * ```ts
   * import { openView } from 'songstress/testing'
   *
   * declare const code: string // the path of the view's code
   *
   * const view = openView({ html: '<button id="add">Add</button>' })
   * await import(code)
   * await view.click('add')
   * ```
   */
  click(id: string): Promise<void>
  /** Types into a field: its input, then its change.
   * @param id - The field's id.
   * @param value - What is typed.
   * @example
   * ```ts
   * import { openView } from 'songstress/testing'
   *
   * declare const code: string // the path of the view's code
   *
   * const view = openView({ html: '<input id="name">' })
   * await import(code)
   * await view.type('name', 'Prince')
   * ```
   */
  type(id: string, value: string): Promise<void>
  /** Hands the code any other event: a key, a resize, the theme, a message.
   * @param event - The event, as the frame tells it.
   * @example
   * ```ts
   * import { openView } from 'songstress/testing'
   *
   * declare const code: string // the path of the view's code
   *
   * const view = openView({ html: '<p id="size"></p>' })
   * await import(code)
   * await view.send({ type: 'resize', width: 400, height: 300 })
   * ```
   */
  send(event: ViewEvent): Promise<void>
  /** Asks a canvas for one frame, drawn on a context of the test's own; answers whether the code drew one.
   * @param canvas - The canvas element's id.
   * @param context - What the code draws on.
   * @param frame - Its size and ratio; left out, 320 by 160 at one pixel a point.
   * @example
   * ```ts
   * import { openView } from 'songstress/testing'
   *
   * declare const code: string // the path of the view's code
   *
   * const view = openView({ html: '<canvas id="scope"></canvas>' })
   * await import(code)
   * const calls: string[] = []
   * const drew = await view.draw('scope', { fillRect: () => calls.push('fillRect') })
   * console.log(drew, calls)
   * ```
   */
  draw(canvas: string, context: unknown, frame?: Partial<CanvasFrame>): Promise<boolean>
  /**
   * Tells `changed` each time the code changes what the test holds of the
   * view: a patch applied to its elements, a canvas made or taken away, a
   * frame drawn (API 0.1.18). A change the code makes later, once a promise
   * of its own resolved, say, reaches the test on this word: wait for it with
   * no clock of the test's, never by reading the elements again and again.
   * Told at once, as the frame takes the message; `dispose()` stops it.
   * @param changed - Called after each change, with nothing: read the view.
   * @example
   * ```ts
   * import { openView } from 'songstress/testing'
   *
   * declare const code: string // the path of the view's code
   *
   * const view = openView({ html: '<p id="status">Loading</p>' })
   * await import(code)
   * await new Promise<void>((resolve) => {
   *   const listening = view.subscribe(() => {
   *     if (view.element('status').text !== 'Ready') return
   *     listening.dispose()
   *     resolve()
   *   })
   * })
   * console.log(view.element('status').text)
   * ```
   */
  subscribe(changed: () => void): Disposable
  /**
   * Resolves once `seen` holds of the view (API 0.1.18): at once when it
   * holds now, else at the first change after which it does, on
   * `subscribe`'s word, never a clock. Rejects with what `seen` throws, or
   * when the view is closed first.
   * @param seen - Asked of the view now and after each change.
   * @example
   * ```ts
   * import { openView } from 'songstress/testing'
   *
   * declare const code: string // the path of the view's code
   *
   * const view = openView({ html: '<p id="status">Loading</p>' })
   * await import(code)
   * await view.until((opened) => opened.element('status').text === 'Ready')
   * console.log(view.element('status').text) // Ready
   * ```
   */
  until(seen: (view: OpenedView) => boolean): Promise<void>
  /** Takes the frame away.
   * @example
   * ```ts
   * import { openView } from 'songstress/testing'
   *
   * declare const code: string // the path of the view's code
   *
   * const view = openView({ html: '<p id="count">0</p>' })
   * await import(code)
   * view.close()
   * ```
   */
  close(): void
}

const slot = globalThis as { [VIEW_PORT]?: unknown; [VIEW_RUNTIME]?: ViewRuntime; OffscreenCanvas?: unknown }

/** The views open in this test, by id: what `ui.views.post` reaches, resolving once the view's code has heard it and
 * what it changed has reached the frame. */
const open = new Map<string, (data: unknown) => Promise<void>>()

/** Every view a test holds open, to close when its extension is switched off. */
const held = new Map<OpenedView, unknown>()

/** The OffscreenCanvas the test had before any view it holds opened: what comes back once none is open. */
let outside: unknown

/** The extension is switched off: every view the test holds closes, as an app takes a switched-off extension's view
 * down (the web's ViewFrame: "This view isn't one the app can show. It may have been switched off."). */
export function closeViews(): void {
  // Newest first: each view put back what was there before it opened, so the test's own comes back last.
  for (const view of [...held.keys()].reverse()) view.close()
}

/** What `ui.views.post` does in a test: the message, handed to a view of that id when one is open, answered once
 * what the view's code changed of it has been applied (the frame's pace held to, by the runtime's word). One that is
 * no JSON, or larger than the app carries, is `invalid`, as the app answers it. */
export async function postToView(view: string, message: unknown): Promise<boolean> {
  let text: string | undefined
  try {
    text = JSON.stringify(message ?? null)
  } catch {
    text = undefined
  }
  if (text === undefined || utf8Length(text) > VIEW_CAPS.postBytes) throw new SongstressError('invalid', `A message to a view is JSON of ${VIEW_CAPS.postBytes} bytes at most.`)
  const deliver = open.get(view)
  if (!deliver) return false
  await deliver(JSON.parse(text))
  return true
}

/** The ids of a markup's elements. */
const idsIn = (html: string): Set<string> => new Set([...html.matchAll(/\sid\s*=\s*["']([^"']+)["']/g)].map((found) => found[1] ?? ''))

/** The microtask turns a listener's own promises get before the runtime is asked what waits: as many as a mounted
 * target's settle gives its handler (mounted.ts). */
const TURNS = 20

/** What the code's listeners set off has run, and every change it made has reached the frame at the frame's pace:
 * by the runtime's word (`sent`), never a clock. */
async function settled(): Promise<void> {
  for (let turn = 0; turn < TURNS; turn += 1) await Promise.resolve()
  await slot[VIEW_RUNTIME]?.sent()
}

/**
 * Opens an in-app view for a test, as the app's frame holds one: open it before the view's code is imported,
 * then import the code, and use what the markup shows.
 * @param options - The view's HTML, and where it is.
 * @returns The view: its elements as the code changed them, and the person's events.
 * @example
 * ```ts
 * import { openView } from 'songstress/testing'
 * import { expect, test } from 'vitest'
 *
 * declare const code: string // the path of the view's code: on('click', …) and update('count', …)
 *
 * test('a click counts', async () => {
 *   const view = openView({ html: '<button id="add">Add</button><p id="count">0</p>' })
 *   await import(code)
 *   await view.click('add')
 *   expect(view.element('count').text).toBe('1')
 *   view.close()
 * })
 * ```
 */
export function openView(options: OpenViewOptions): OpenedView {
  const ids = idsIn(options.html)
  const elements = new Map<string, Record<string, unknown>>()
  const patches: ViewPatchOp[][] = []
  const canvases = new Set<string>()
  const frames: unknown[] = []
  const listeners = new Set<() => void>()
  const closing = goneSet()
  let receive: ((message: unknown) => void) | undefined
  const tell = (message: unknown) => receive?.(message)
  const view = options.view ?? 'view'
  const start = {
    t: 'view',
    view,
    params: options.params ?? {},
    size: options.size ?? { width: 360, height: 240 },
    theme: options.theme ?? { mode: 'dark', tokens: {} },
    reducedMotion: options.reducedMotion ?? false,
    canvas: options.canvas ?? true,
  }
  const attach = (listener: (message: unknown) => void) => {
    receive = listener
    listener(start)
  }
  // The frame's second of canvas messages, counted as it counts them.
  const canvasPace = { since: Number.NEGATIVE_INFINITY, count: 0 }
  // A runtime loaded before (a test's module cache keeps a package's) starts afresh; one loaded after attaches.
  const loaded = slot[VIEW_RUNTIME]
  const port = (slot[VIEW_PORT] = {
    attach,
    post(message: ViewWorkerMessage) {
      if (message.t === 'canvas') {
        const now = Date.now()
        if (now - canvasPace.since >= 1000) Object.assign(canvasPace, { since: now, count: 0 })
        canvasPace.count += 1
        if (canvasPace.count > VIEW_CAPS.canvasMessagesPerSecond) throw new Error(`The frame would stop the view's code as a flood: ${canvasPace.count} canvas messages in a second.`)
        if ('off' in message) canvases.delete(message.id)
        // A canvas past the four the frame draws is not drawn (named again, one is replaced).
        else if (canvases.has(message.id) || canvases.size < VIEW_CAPS.canvases) canvases.add(message.id)
      } else if (message.t === 'frame') frames.push(message.bitmap)
      else applied(message)
      for (const changed of [...listeners]) changed()
    },
  })
  // The frame's second: patches counted from the first after a second's pause, as the frame counts them.
  const pace = { since: Number.NEGATIVE_INFINITY, count: 0 }
  function applied(message: unknown): void {
    const read = readViewPatch(message)
    if (!read.ok) throw new Error(`The frame would refuse this patch and stop the view's code: ${read.why}.`)
    const now = Date.now()
    if (now - pace.since >= 1000) Object.assign(pace, { since: now, count: 0 })
    pace.count += 1
    if (pace.count > VIEW_CAPS.patchesPerSecond) throw new Error(`The frame would stop the view's code as a flood: ${pace.count} patches in a second.`)
    patches.push(read.ops)
    for (const [id, field, value] of read.ops) if (ids.has(id)) elements.set(id, { ...elements.get(id), [field]: value })
  }
  if (loaded) {
    loaded.reset()
    attach(loaded.receive)
  }
  const deliver = async (data: unknown) => {
    tell({ t: 'event', event: { type: 'message', data } })
    await settled()
  }
  open.set(view, deliver)
  // The code's canvas draws on the context the test hands `draw`, whichever canvas it made first.
  let drawingOn: object = {}
  const forward = new Proxy({}, {
    get: (_, key) => {
      const part = (drawingOn as Record<PropertyKey, unknown>)[key]
      return typeof part === 'function' ? part.bind(drawingOn) : part
    },
  })
  if (held.size === 0) outside = slot.OffscreenCanvas
  const drawing = (slot.OffscreenCanvas = class {
    constructor(
      public width: number,
      public height: number,
    ) {}
    getContext = () => forward
    transferToImageBitmap = () => ({ width: this.width, height: this.height })
  })
  let closed = false
  const send = async (event: ViewEvent) => {
    if (closed) throw new Error(`The view is closed: "${view}" takes no more input, as an app's frame gone takes none.`)
    tell({ t: 'event', event })
    await settled()
  }
  const opened: OpenedView = {
    element(id) {
      if (!ids.has(id)) throw new Error(`The view's markup has no element with the id "${id}".`)
      return { ...elements.get(id) } as ViewElement
    },
    patches,
    get canvases() {
      return [...canvases]
    },
    click: (id) => send({ type: 'click', id, x: 0, y: 0 }),
    async type(id, value) {
      await send({ type: 'input', id, value })
      await send({ type: 'change', id, value })
    },
    send,
    async draw(canvas, context, frame = {}) {
      if (closed) throw new Error(`The view is closed: "${view}" draws no more, as an app's frame gone draws none.`)
      const drawn = frames.length
      drawingOn = context as object
      tell({ t: 'tick', canvas, tick: drawn + 1, frame: { width: 320, height: 160, pixelRatio: 1, ...frame } })
      await settled()
      return frames.length > drawn
    },
    subscribe(changed) {
      const listener = () => changed()
      listeners.add(listener)
      return { dispose: () => void listeners.delete(listener) }
    },
    until: (seen) => waitFor(() => seen(opened), { subscribe: opened.subscribe, gone: closing.gone }, 'until: the view was closed before what it waited for showed.'),
    close() {
      // Once: a second close (the test's own, after the extension was switched off) changes nothing.
      if (closed) return
      closed = true
      held.delete(opened)
      // The newest view still open draws on; once none is, the test's own comes back, whatever order they close in.
      slot.OffscreenCanvas = held.size > 0 ? [...held.values()].at(-1) : outside
      closing.went()
      listeners.clear()
      // Only what is its own: a view of the same id opened since keeps its posts and its port.
      if (open.get(view) === deliver) open.delete(view)
      if (slot[VIEW_PORT] === port) delete slot[VIEW_PORT]
    },
  }
  held.set(opened, drawing)
  return opened
}
