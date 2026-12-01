// JSON read defensively: a part that is missing, or of another type than
// expected, reads as empty rather than throwing. The tree reader is built on
// these, and an app reads its server's other answers with them too.

/**
 * `value` when it is a plain object, else `{}`.
 * @param value - Any JSON value.
 * @example
 * ```ts
 * import { objectOf } from 'songstress/ui'
 *
 * objectOf({ id: 'a' }).id // 'a'
 * objectOf(['a']).id // undefined: a list is no object
 * ```
 */
export const objectOf = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : {}

/**
 * `value` when it is a string, else `""`.
 * @param value - Any JSON value.
 * @example
 * ```ts
 * import { textOf } from 'songstress/ui'
 *
 * textOf('Blue in Green') // 'Blue in Green'
 * textOf(42) // ''
 * ```
 */
export const textOf = (value: unknown): string => (typeof value === 'string' ? value : '')

/**
 * `value` when it is an array, else `[]`.
 * @param value - Any JSON value.
 * @example
 * ```ts
 * import { listOf } from 'songstress/ui'
 *
 * listOf([1, 2]).length // 2
 * listOf({ length: 2 }).length // 0
 * ```
 */
export const listOf = (value: unknown): unknown[] => (Array.isArray(value) ? value : [])

/**
 * The strings in `value` when it is an array, else `[]`.
 * @param value - Any JSON value.
 * @example
 * ```ts
 * import { stringsOf } from 'songstress/ui'
 *
 * stringsOf(['a', 1, 'b']) // ['a', 'b']
 * ```
 */
export const stringsOf = (value: unknown): string[] =>
  listOf(value).filter((item): item is string => typeof item === 'string')

/**
 * `value` when it is a finite number, else `null`.
 * @param value - Any JSON value.
 * @example
 * ```ts
 * import { numberOf } from 'songstress/ui'
 *
 * numberOf(3.5) // 3.5
 * numberOf('3.5') // null
 * ```
 */
export const numberOf = (value: unknown): number | null =>
  typeof value === 'number' && Number.isFinite(value) ? value : null
