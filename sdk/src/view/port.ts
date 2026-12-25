// Where what holds a view's code and the code's runtime (songstress/view) find
// each other: keys of the global object, in a module of their own that runs
// nothing, so importing the testing entry (songstress/testing's openView) never
// starts a view's runtime.

import type { ViewWorkerMessage } from '../ui/viewContract'

/** A test's frame: the runtime hands it its receiver, and posts to it in place of the worker's own `postMessage`. */
export const VIEW_PORT = Symbol.for('songstress.view')

/** The runtime loaded last: a test's frame opened after it finds it here, and starts it afresh. */
export const VIEW_RUNTIME = Symbol.for('songstress.view.runtime')

/** The frame's start (`ViewStart`), left here before the view's code runs, by the app's frame (its prelude.view.js) and
 * by a built view's own runner: the code reads where it is from its first statement on, and a message reaches a
 * worker only after that. An app older than API 0.1.17 leaves none, and its start comes as the message alone. */
export const VIEW_START = Symbol.for('songstress.view.start')

export interface ViewPort {
  attach(receive: (message: unknown) => void): void
  post(message: ViewWorkerMessage): void
}

export interface ViewRuntime {
  receive(message: unknown): void
  /** Forgets the code's listeners, canvases and changes not yet sent: a new view's code is about to load. */
  reset(): void
  /** Resolves once every change the code made has gone to the frame: no patch and no canvas message waits for the
   * frame's pace. A test's frame waits on this, never on a clock. */
  sent(): Promise<void>
}
