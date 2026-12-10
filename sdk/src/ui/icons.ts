// Songstress's icon set, as an extension names it: a manifest's `icon`, a
// row's, a button's, a status item's. Each app draws a name in its own glyphs
// (the phones in SF-like and Material ones, the web and the desktop in their
// line icons), and a name an app does not know is drawn as the extension mark
// (SPEC.md, section 5). It imports nothing, so an app takes it alone.

/**
 * Every name Songstress's apps draw with a glyph of their own, in order. A
 * name outside the set is still allowed, and is drawn as the extension mark.
 *
 * @example
 * ```ts
 * import { ICON_NAMES } from 'songstress/ui'
 *
 * ICON_NAMES.includes('heart') // true
 * ```
 */
export const ICON_NAMES = [
  'add',
  'album',
  'artist',
  'calendar',
  'chart',
  'check',
  'clock',
  'close',
  'cloud',
  'copy',
  'download',
  'edit',
  'extension',
  'external',
  'filter',
  'flame',
  'folder',
  'globe',
  'headphones',
  'heart',
  'image',
  'info',
  'key',
  'library',
  'link',
  'list',
  'lock',
  'lyrics',
  'mic',
  'music',
  'notification',
  'pause',
  'people',
  'person',
  'play',
  'playlist',
  'queue',
  'radio',
  'refresh',
  'remove',
  'search',
  'server',
  'settings',
  'share',
  'shuffle',
  'sparkles',
  'star',
  'sync',
  'tag',
  'timer',
  'trash',
  'warning',
] as const

/** A name of Songstress's icon set: one every app draws with a glyph of its own. */
export type KnownIconName = (typeof ICON_NAMES)[number]

const KNOWN: ReadonlySet<string> = new Set(ICON_NAMES)

/**
 * Whether `name` is one of the set's names, which an app draws as its own
 * glyph; any other is drawn as the extension mark.
 *
 * @example
 * ```ts
 * import { isKnownIcon } from 'songstress/ui'
 *
 * isKnownIcon('heart') // true
 * isKnownIcon('unicorn') // false: drawn as the extension mark
 * ```
 */
export function isKnownIcon(name: unknown): name is KnownIconName {
  return typeof name === 'string' && KNOWN.has(name)
}
