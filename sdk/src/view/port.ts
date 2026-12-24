// Where a test's frame and the runtime of a view's code find each other
// (songstress/testing's openView and songstress/view): two keys of the global
// object, in a module of their own that runs nothing, so importing the testing
// entry never starts a view's runtime.

import type { ViewWorkerMessage } from '../ui/viewContract'

/** A test's frame: the runtime hands it its receiver, and posts to it in place of the worker's own `postMessage`. */
export const VIEW_PORT = Symbol.for('songstress.view')

/** The runtime loaded last: a test's frame opened after it finds it here, and starts it afresh. */
export const VIEW_RUNTIME = Symbol.for('songstress.view.runtime')

export interface ViewPort {
  attach(receive: (message: unknown) => void): void
  post(message: ViewWorkerMessage): void
}

export interface ViewRuntime {
  receive(message: unknown): void
  /** Forgets the code's listeners, canvases and changes not yet sent: a new view's code is about to load. */
  reset(): void
}
