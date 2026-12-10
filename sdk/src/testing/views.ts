// An in-app view held as the app's frame holds one, for a test: the view's
// code (`songstress/view`) is handed the frame's start and the person's
// events, and its patches are applied to the elements of its markup by id,
// read as the frame reads them (`readViewPatch`). Nothing is drawn: a test
// reads what each element became.

import { SongstressError } from '../api/common'
import { utf8Length } from '../manifest/scan'
import type { CanvasFrame } from '../ui/protocol'
import { readViewPatch, VIEW_CAPS, type ViewEvent, type ViewImage, type ViewPatchOp, type ViewTheme, type ViewWorkerMessage } from '../ui/viewContract'
import { VIEW_PORT, VIEW_RUNTIME, type ViewRuntime } from '../view/port'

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
  /** Clicks an element, as the frame tells it, and waits for the code's changes.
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

/** The views open in this test, by id: what `ui.views.post` reaches. */
const open = new Map<string, (data: unknown) => void>()

/** What `ui.views.post` does in a test: the message, handed to a view of that id when one is open. One that is no
 * JSON, or larger than the app carries, is `invalid`, as the app answers it. */
export function postToView(view: string, message: unknown): boolean {
  let text: string | undefined
  try {
    text = JSON.stringify(message ?? null)
  } catch {
    text = undefined
  }
  if (text === undefined || utf8Length(text) > VIEW_CAPS.postBytes) throw new SongstressError('invalid', `A message to a view is JSON of ${VIEW_CAPS.postBytes} bytes at most.`)
  const deliver = open.get(view)
  deliver?.(JSON.parse(text))
  return deliver !== undefined
}

/** The ids of a markup's elements. */
const idsIn = (html: string): Set<string> => new Set([...html.matchAll(/\sid\s*=\s*["']([^"']+)["']/g)].map((found) => found[1] ?? ''))

/** The code's changes sent: its patches wait a few milliseconds at most (the frame's pace). */
const settled = () =>
  new Promise<void>((resolve) => (globalThis as unknown as { setTimeout(run: () => void, ms: number): unknown }).setTimeout(resolve, 10))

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
  slot[VIEW_PORT] = {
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
    },
  }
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
  open.set(view, (data) => tell({ t: 'event', event: { type: 'message', data } }))
  // The code's canvas draws on the context the test hands `draw`, whichever canvas it made first.
  let drawingOn: object = {}
  const forward = new Proxy({}, {
    get: (_, key) => {
      const part = (drawingOn as Record<PropertyKey, unknown>)[key]
      return typeof part === 'function' ? part.bind(drawingOn) : part
    },
  })
  const before = slot.OffscreenCanvas
  slot.OffscreenCanvas = class {
    constructor(
      public width: number,
      public height: number,
    ) {}
    getContext = () => forward
    transferToImageBitmap = () => ({ width: this.width, height: this.height })
  }
  const send = async (event: ViewEvent) => {
    tell({ t: 'event', event })
    await settled()
  }
  return {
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
      const drawn = frames.length
      drawingOn = context as object
      tell({ t: 'tick', canvas, tick: drawn + 1, frame: { width: 320, height: 160, pixelRatio: 1, ...frame } })
      await settled()
      return frames.length > drawn
    },
    close() {
      open.delete(view)
      delete slot[VIEW_PORT]
      slot.OffscreenCanvas = before
    },
  }
}
