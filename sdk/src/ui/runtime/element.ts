import { UI_CAPS } from '../caps'
import { UI_RUNTIME, type UiRuntime } from '../protocol'
import type { SdkComponent, UiElement, UiNode } from '../components/types'
import { isOurs, ours, toChild, wrapped } from './children'
import { dispatch, drawCanvas, present } from './mounts'
import { createElement, isValidElement, PreactFragment } from './preact'
import { flushNow } from './schedule'

// Elements, and the JSX runtime's one function (design 4.4). A node's wire
// props travel as ONE Preact prop, `p`, on an element named `s-<type>`
// (never the bare type: Preact treats `progress`, `textarea`, `template`,
// `svg` and `math` as the HTML elements they name). Three more names: `$`,
// a part with no type (a menu entry, a tab); `$slot`, children read back
// under a key of their parent's; `$raw`, a hand-written node.

/** Where `jsx` hands one of the SDK's components its JSX key: Preact keeps
 * the key to itself, and the wire `key` is that key. */
const KEY = '$key'

/** A node of `type` with its wire props, its children as Preact takes them. */
export function host(type: string, props: Record<string, unknown>, children?: unknown): UiElement {
  return stamped(createElement(type === '$' ? '$' : `s-${type}`, { p: props }, toChild(children)))
}

/** An element, carrying the runtime that made it, which alone renders it (UI_RUNTIME): so is a component of
 * songstress/ui called as a function, `Text({ text })`, as well as each element JSX makes. */
function stamped(element: unknown): UiElement {
  ;(element as Record<symbol, unknown>)[UI_RUNTIME] = RUNTIME
  return element as UiElement
}

/** Children read back under their parent's key `name`: a list, or one node
 * (`one`); `deeper` when the reader counts the list as a level of depth;
 * `some` when a list that holds nothing is left out, as children never given
 * are (a lazy tree node's `{list?.map(...)}`). */
export function slot(name: string, children: unknown, options: { one?: boolean; deeper?: boolean; uncounted?: boolean; some?: boolean } = {}): unknown {
  if (children === undefined || children === null) return null
  const p = { name, one: options.one === true, deeper: options.deeper === true, uncounted: options.uncounted === true, some: options.some === true }
  return createElement('$slot', { p }, toChild(children))
}

/** A container's blocks: always a list under `children`, empty or not, and
 * one level deeper. */
export const blocks = (children: unknown): unknown => slot('children', children ?? [], { deeper: true })

/** A component's props as wire props: all but `children` and those it
 * names (which it says otherwise), with its JSX key as the node's `key`. */
export function own(props: object, ...left: string[]): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  for (const [name, value] of Object.entries(props)) {
    if (name !== 'children' && name !== KEY && !left.includes(name)) out[name] = value
  }
  const key = (props as Record<string, unknown>)[KEY]
  if (typeof key === 'string') out.key = Array.from(key).slice(0, UI_CAPS.key).join('')
  return out
}

/** One of the SDK's components, made from what it renders. Marked free of
 * side effects for the bundler, so a bundle carries only the components its
 * code uses (making one only marks it as the SDK's). */
/* @__NO_SIDE_EFFECTS__ */
export function component<Props>(render: (props: Props) => UiElement): SdkComponent<Props> {
  return ours(render) as unknown as SdkComponent<Props>
}

/** Groups children without a node of its own. */
export const Fragment = PreactFragment as unknown as (props: { children?: UiNode }) => UiElement

/**
 * The JSX factory: what a `.tsx` file compiles each element to, with
 * `jsxImportSource` `songstress/ui` (or `songstress/ui/server` for server
 * code). A tag is a component of `songstress/ui` or one of the author's own,
 * never a lower-case name.
 * @param type - The component.
 * @param props - Its props, `children` among them.
 * @param key - Its JSX `key`: the node's `key` on the wire.
 * @example
 * ```ts
 * import { jsx } from 'songstress/ui/jsx-runtime'
 * import { Text } from 'songstress/ui'
 *
 * // What `<Text style="title">Played lately</Text>` compiles to.
 * const title = jsx(Text, { style: 'title', children: 'Played lately' })
 * ```
 */
export function jsx(type: unknown, props: Record<string, unknown> | null, key?: string | number): UiElement {
  const { children, ...rest } = props ?? {}
  if (key !== undefined) {
    rest.key = key
    if (isOurs(type)) rest[KEY] = String(key)
  }
  const made = typeof type === 'function' && type !== PreactFragment && !isOurs(type) ? wrapped(type as (props: Record<string, unknown>) => unknown) : type
  if (children === undefined) return stamped(createElement(made, rest))
  // A Fragment's children are drawn as they are: taken as a child is (toChild), so a hand-written node in it is a
  // node, as anywhere else a component's output stands. Left to Preact, a plain object there was no child: it was
  // dropped, and the next render failed on what it had left.
  return stamped(createElement(made, rest, made === PreactFragment ? toChild(children) : children))
}

/** The JSX factory of an element with several children, which a compiler
 * tells apart from `jsx`: here they are one function. */
export const jsxs: typeof jsx = jsx

// The runtime announces itself here, at the top level of the module `jsx`
// comes from: no element can exist unless this ran, and a bundle with no JSX
// carries none of it. An import made only to run a module would be dropped
// by the bundler (the package says "sideEffects": false).
// Every copy joins the list: a test that resets its modules holds two, each rendering its own elements.
const RUNTIME: UiRuntime = { isElement: isValidElement, present, dispatch, flush: flushNow, draw: drawCanvas }
const global = globalThis as Record<symbol, unknown>
// What another SDK left there is no list of copies: a list starts here.
if (!Array.isArray(global[UI_RUNTIME])) global[UI_RUNTIME] = []
;(global[UI_RUNTIME] as UiRuntime[]).push(RUNTIME)
