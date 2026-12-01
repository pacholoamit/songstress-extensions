// songstress/ui/jsx-runtime: what TypeScript and the bundler import for a
// `.tsx` file whose `jsxImportSource` is `songstress/ui` (the starter's
// tsconfig.json, and `songstress build` with no tsconfig at all).

import type { PanelContent, Screen, StatusContent } from '../api/ui'
import type { UiElement, UiNode } from './components/types'

export { Fragment, jsx, jsxs } from './runtime/element'

/** The JSX of client code: a tag is a component, never a lower-case name;
 * a handler may be a function. */
export declare namespace JSX {
  /** What every tag makes. */
  type Element = UiElement
  /** What may stand as a tag: a component, which may answer a plain node, a
   * screen, a panel's content or a status item's. */
  type ElementType = (props: never) => UiNode | Screen | PanelContent | StatusContent
  /** Where a component takes its children. */
  interface ElementChildrenAttribute {
    children: unknown
  }
  /** What every tag takes beside its props: its name among its siblings. */
  interface IntrinsicAttributes {
    key?: string | number
  }
  /** There are no lower-case tags. */
  interface IntrinsicElements {}
}
