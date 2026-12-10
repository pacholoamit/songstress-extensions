// The types of preact.js: the one module that imports Preact (11.2.0, MIT,
// bundled into the SDK at build: an author installs nothing beside
// `songstress`). The import is in a JavaScript file and its types are
// written here, so TypeScript never reads Preact's own declarations: they
// bring the DOM's library with them (`/// <reference lib="dom" />`), and the
// SDK compiles with ES2023's alone. No declaration of the package names
// `preact`. Preact's public option hooks `debounceRendering` and
// `requestAnimationFrame` are used, and one private one, `__h` (its `_hook`,
// under the name its build gives it): ui/hooks.ts's guard of a hook called
// outside a component. No type holds that name to Preact's, so a test does
// (ui/conformance/hooks.test.tsx, "a hook outside a component"): it fails on a
// Preact that calls the option otherwise.

/** One of Preact's elements, as the runtime handles it. */
export interface PreactElement {
  readonly type: unknown
  readonly props: Record<string, unknown>
  readonly key: unknown
}

/** A Preact component of the runtime's own. */
export type PreactComponent = (props: Record<string, unknown>) => unknown

/** The class components derive from: the runtime's root alone is one. */
export interface PreactClass {
  props: Record<string, unknown>
  state: Record<string, unknown>
  setState(state: Record<string, unknown>): void
}

/** What Preact asks of a node it renders into, and of the nodes it makes
 * from that node's document: the runtime's document gives these and no more
 * (no attributes, no events, no styles). */
export interface PreactNode {
  readonly ownerDocument: unknown
  readonly nodeType: number
  readonly localName: string
  readonly parentNode: PreactNode | null
  readonly firstChild: PreactNode | null
  readonly nextSibling: PreactNode | null
  /** Inserts `node` before `reference`, or at the end: Preact's one way to place a node. */
  insertBefore(node: never, reference: never): PreactNode
  /** Takes the node out of its parent: Preact's one way to drop one. */
  remove(): void
}

/** The option hooks the runtime sets. */
export interface PreactOptions {
  debounceRendering?: (process: () => void) => void
  requestAnimationFrame?: (flush: () => void) => void
  /** Preact's `_hook`, as its build names it: asked before every hook with the component rendering now, null when
   * this copy of Preact renders none (preact/debug refuses a hook there the same way). */
  __h?: (component: unknown, index: number, type: number) => void
}

export declare const createElement: (type: unknown, props: Record<string, unknown> | null, ...children: unknown[]) => PreactElement
export declare const render: (element: unknown, target: PreactNode) => void
export declare const options: PreactOptions
export declare const Component: new (props: Record<string, unknown>) => PreactClass
export declare const PreactFragment: PreactComponent
export declare const isValidElement: (value: unknown) => value is PreactElement

/** Preact's hooks, which songstress/ui's hooks of the same names wrap. */
export declare const hooks: {
  readonly useState: <State>(initial: State | (() => State)) => [State, (next: State | ((was: State) => State)) => void]
  readonly useReducer: <State, Change>(reducer: (state: State, change: Change) => State, initial: State) => [State, (change: Change) => void]
  readonly useEffect: (effect: () => void | (() => void), deps?: readonly unknown[]) => void
  readonly useMemo: <Value>(make: () => Value, deps: readonly unknown[]) => Value
  readonly useRef: <Value>(initial: Value) => { current: Value }
  readonly useCallback: <Fn extends (...args: never[]) => unknown>(fn: Fn, deps: readonly unknown[]) => Fn
}
