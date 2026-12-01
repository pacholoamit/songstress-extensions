// The globals of the sandbox that the runtime uses: every place an
// extension's code runs has them (sandbox.d.ts declares them for that code),
// while the SDK itself compiles with ES2023's library alone. Read from the
// global object when called, so a test's fake timers are the ones used.

/** A canvas of the worker's own, as the canvas runtime uses one. */
export interface WorkerCanvas {
  width: number
  height: number
  getContext(kind: '2d' | 'webgl2'): unknown
  transferToImageBitmap(): unknown
}

interface Globals {
  /** The worker's canvas, where the platform has one. */
  OffscreenCanvas?: new (width: number, height: number) => WorkerCanvas
  /** The worker's own post to the page that holds it: a canvas's frame goes this way, never through the bridge. */
  postMessage?(message: unknown, transfer: unknown[]): void
  setTimeout(run: () => void, ms: number): unknown
  clearTimeout(timer: unknown): void
  console: {
    info(...words: unknown[]): void
    warn(...words: unknown[]): void
    error(...words: unknown[]): void
  }
}

export const sandbox = globalThis as unknown as Globals
