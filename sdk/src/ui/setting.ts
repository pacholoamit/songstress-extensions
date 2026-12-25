// What a declared setting reads as (SPEC.md, section 5): the value that was
// kept, while the setting, as the installed version declares it, takes it: its
// type, its bounds, its options. The server holds each save to them, and every
// host a value kept from before an update.
// testdata/data/kept-settings.json holds the server, the apps and the mock host
// to one table.

import type { SettingValue } from '../api/data'

/** The parts of a declared setting that say what it takes. A bound left out, or null, is none. */
export interface SettingTakes {
  /** One of the manifest's setting types; any other says nothing of its values. */
  readonly type?: unknown
  readonly maxLength?: number | null
  readonly minimum?: number | null
  readonly maximum?: number | null
  readonly options?: readonly { readonly value: string }[]
}

/** The types of the settings that hold a text. */
const TEXTS: readonly unknown[] = ['string', 'secret', 'select']

/** What a setting reads as with `kept` kept: that value, a number or an on and off as its text where the setting holds a
 * text now, or undefined for one it does not take, and for none.
 *
 * @example
 * ```ts
 * import { settingReads } from 'songstress/ui/reader'
 *
 * const quality = { type: 'select', options: [{ value: 'low' }, { value: 'high' }] }
 * console.log(settingReads(quality, 'high')) // high
 * console.log(settingReads(quality, 'best')) // undefined: an update took that choice away
 * console.log(settingReads({ type: 'string' }, 320)) // 320, as text
 * ```
 */
export function settingReads(setting: SettingTakes, kept: unknown): SettingValue | undefined {
  const value = TEXTS.includes(setting.type) && (typeof kept === 'number' || typeof kept === 'boolean') ? String(kept) : kept
  return takes(setting, value) ? value : undefined
}

function takes(setting: SettingTakes, value: unknown): value is SettingValue {
  switch (setting.type) {
    case 'string':
    case 'secret':
      return typeof value === 'string' && Array.from(value).length <= (setting.maxLength ?? Infinity)
    case 'number':
      return typeof value === 'number' && value >= (setting.minimum ?? -Infinity) && value <= (setting.maximum ?? Infinity)
    case 'boolean':
      return typeof value === 'boolean'
    case 'select':
      return setting.options?.some((option) => option.value === value) ?? false
    default:
      return value !== undefined && value !== null
  }
}
