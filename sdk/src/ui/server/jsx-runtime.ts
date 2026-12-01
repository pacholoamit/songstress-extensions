// songstress/ui/server/jsx-runtime: the JSX of server code, which a file
// asks for with `/** @jsxImportSource songstress/ui/server */` at its top.
// The same elements as songstress/ui's; only the types differ: none of
// Songstress's components takes a function there, so a handler is an action
// when the file compiles. (A file without the line compiles with functions
// allowed, and the server's one pass refuses one when it renders.)

import type { JSX as ClientJSX } from '../jsx-runtime'
import type { SdkComponent } from '../components/types'

export { Fragment, jsx, jsxs } from '../runtime/element'

/** The JSX of server code: as client code's, but none of Songstress's
 * components takes a function. */
export declare namespace JSX {
  /** What every tag makes. */
  type Element = ClientJSX.Element
  /** What may stand as a tag. */
  type ElementType = ClientJSX.ElementType
  /** Where a component takes its children. */
  type ElementChildrenAttribute = ClientJSX.ElementChildrenAttribute
  /** What every tag takes beside its props. */
  type IntrinsicAttributes = ClientJSX.IntrinsicAttributes
  /** There are no lower-case tags. */
  type IntrinsicElements = ClientJSX.IntrinsicElements
  /** Songstress's components take no function on the server; an author's
   * own component keeps its function props. */
  type LibraryManagedAttributes<Component, Props> = Component extends SdkComponent<never>
    ? { [Name in keyof Props]: Exclude<Props[Name], (...args: never[]) => unknown> }
    : Props
}
