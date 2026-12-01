import { createElement, isValidElement, type PreactComponent } from './preact'

// What a component may hold as children and answer, as Preact takes it
// (design section 2.1, "Children rules"): an element stays an element; text
// and numbers stay (Preact makes text nodes of them, read back as text
// blocks); null, undefined, true and false draw nothing; a list is
// flattened; a plain object is a hand-written node, kept as written by a
// leaf of its own (`$raw`). A file of its own so that mounts.ts can use it
// without importing element.ts, which imports mounts.ts.

/** A child as Preact takes it. */
export function toChild(value: unknown): unknown {
  if (value === null || value === undefined || typeof value === 'boolean') return null
  if (typeof value === 'string' || typeof value === 'number') return value
  if (Array.isArray(value)) return value.map(toChild)
  if (isValidElement(value)) return value
  if (typeof value === 'object') return createElement('$raw', { p: value })
  return null
}

const OURS = new WeakSet<object>()

/** Marks one of the SDK's own components: it makes elements already, and is
 * never wrapped. */
export function ours<Component extends object>(component: Component): Component {
  OURS.add(component)
  return component
}

/** Whether `type` is one of the SDK's own components. */
export const isOurs = (type: unknown): boolean => typeof type === 'function' && OURS.has(type)

const WRAPPERS = new WeakMap<object, PreactComponent>()

/** An author's component, its answer taken as a child is: so it may answer
 * an element, text, a list, or a plain node. Wrapped once: the same function
 * is always the same component to Preact, and its hooks belong to the
 * wrapper's instance. */
export function wrapped(component: (props: Record<string, unknown>) => unknown): PreactComponent {
  let wrapper = WRAPPERS.get(component)
  if (!wrapper) {
    const answer: PreactComponent = (props) => toChild(component(props))
    Object.defineProperty(answer, 'name', { value: component.name })
    WRAPPERS.set(component, answer)
    wrapper = answer
  }
  return wrapper
}
