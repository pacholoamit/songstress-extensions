// The extension's settings as the mock host holds them: what the test gave
// (`createMockHost({ settings })`), and what it changed since
// (`host.setSetting`), everyone's or one member's own; past both, the
// manifest's default, as the server answers. And what a save tells the
// code's `settings.onChange`, as each side tells it.

import type { SettingChange, SettingValue } from '../api/index'

/** What the settings hold, by key, as a test gives them: a function answers for one member. */
export type GivenSettings = Record<string, SettingValue | undefined | ((userId: string | undefined) => SettingValue | undefined)>

/** A setting changed since: everyone's, and each member's own. */
interface Changed {
  everyone?: { value: SettingValue | undefined }
  members: Map<string, SettingValue | undefined>
}

/** The settings a mock host reads: a member's own over everyone's, a change over what was given, and the
 * manifest's default (`contributes.settings`) when none holds a value. */
export function createSettings(given: GivenSettings | undefined, contributes: object | undefined) {
  const changed = new Map<string, Changed>()
  const held = (key: string, userId: string | undefined, member: string | undefined): SettingValue | undefined => {
    const change = changed.get(key)
    if (member !== undefined && change?.members.has(member)) return change.members.get(member)
    const kept = given?.[key]
    // What a given function answers for a member is that member's own, kept over a change for everyone.
    const own = typeof kept === 'function' && userId !== undefined ? kept(userId) : undefined
    if (own !== undefined) return own
    if (change?.everyone) return change.everyone.value
    return typeof kept === 'function' ? kept(userId) : kept
  }
  return {
    /** What `key` holds for `member` (in an app, the one signed in), a given function asked for `userId` (the
     * member the code named, if any). */
    get: (key: string, userId: string | undefined, member: string | undefined): SettingValue | undefined =>
      held(key, userId, member) ?? declaredOf(contributes, key)?.default,
    /** Keeps `value` under `key`: `userId`'s own when one is named, else everyone's. */
    set(key: string, value: SettingValue | undefined, userId?: string): void {
      const change: Changed = changed.get(key) ?? { members: new Map() }
      if (userId === undefined) change.everyone = { value }
      else change.members.set(userId, value)
      changed.set(key, change)
    },
  }
}

/** The setting `key` as the manifest declares it, if it does. */
function declaredOf(contributes: object | undefined, key: string): { type?: unknown; default?: SettingValue } | undefined {
  const declared = (contributes as { settings?: unknown } | undefined)?.settings
  if (!Array.isArray(declared)) return undefined
  return (declared as ({ key?: unknown; type?: unknown; default?: SettingValue } | null)[]).find((setting) => setting?.key === key) ?? undefined
}

/** Whether the manifest declares `key` a secret, which no app's code is told of. */
function secretIn(contributes: object | undefined, key: string): boolean {
  return declaredOf(contributes, key)?.type === 'secret'
}

/** What an app tells its code of a save (sandboxes.ts's tellSettingChanged and followDeviceSettings): each save of
 * the member's own setting, the server's or this device's (`mine`), as `settings.get` answers then (`answered`: a
 * cleared setting its default, else no value); never a secret, nor another member's. */
export function toldInApp(contributes: object | undefined, key: string, answered: SettingValue | undefined, mine: boolean): SettingChange | undefined {
  if (!mine || secretIn(contributes, key)) return undefined
  return { key, value: answered }
}

/** What the server tells its entry of a save (API 0.1.17; the server's raise_settings.go): a change of what
 * `settings.get` answers, before and after (a cleared setting answers its default), a secret's value too, which
 * the server entry reads, and a member's own with their id. A save that changed nothing tells nothing.
 * testdata/data/settings-changes.json holds this and the server to one table (conformance case 102). */
export function toldOnServer(key: string, userId: string | undefined, before: SettingValue | undefined, after: SettingValue | undefined): SettingChange | undefined {
  if (before === after) return undefined
  return userId === undefined ? { key, value: after } : { key, value: after, userId }
}
