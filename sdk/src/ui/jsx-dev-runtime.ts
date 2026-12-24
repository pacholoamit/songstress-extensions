// songstress/ui/jsx-dev-runtime: what a development build (Vitest, an
// editor's preview) imports in place of the JSX runtime. The same elements.

import type { UiElement } from './components/types'
import { jsx } from './runtime/element'

export { Fragment } from './runtime/element'
export type { JSX } from './jsx-runtime'

/**
 * The JSX factory of a development build: `jsx`, with what such a build
 * adds about where the element was written left aside.
 * @param type - The component.
 * @param props - Its props, `children` among them.
 * @param key - Its JSX `key`.
 * @example
 * ```ts
 * import { jsxDEV } from 'songstress/ui/jsx-dev-runtime'
 * import { Text } from 'songstress/ui'
 *
 * const title = jsxDEV(Text, { children: 'Played lately' })
 * ```
 */
export function jsxDEV(type: unknown, props: Record<string, unknown> | null, key?: string | number): UiElement {
  return jsx(type, props, key)
}
