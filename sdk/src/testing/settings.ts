// The extension's settings as the mock host holds them: what the test gave
// (`createMockHost({ settings })`), and what it changed since
// (`host.setSetting`), everyone's or one member's own; past both, and in place
// of a value the setting does not take (one kept from before an update), the
// manifest's default, as the server answers. Which required one is empty. And
// what a save tells the code's `settings.onChange`, as each side tells it.

import type { SettingChange, SettingValue, Side } from '../api/index'
import type { SettingScope } from '../manifest/types.generated'
import { settingReads, type SettingTakes } from '../ui/setting'
import { MEMBER } from './work'

/** What the settings hold, by key, as a test gives them: a function answers for one member. */
export type GivenSettings = Record<string, SettingValue | undefined | ((userId: string | undefined) => SettingValue | undefined)>

/** A setting changed since: everyone's, and each member's own. */
interface Changed {
  everyone?: { value: SettingValue | undefined }
  members: Map<string, SettingValue | undefined>
}

/** The settings a mock host reads: a member's own over everyone's, a change over what was given, and the
 * manifest's default (`contributes.settings`) when none holds a value the setting takes. */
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
  /** What `key` holds for `member` (in an app, the one signed in), a given function asked for `userId` (the
   * member the code named, if any). */
  const get = (key: string, userId: string | undefined, member: string | undefined): SettingValue | undefined => {
    const kept = held(key, userId, member)
    const setting = declaredOf(contributes, key)
    return setting ? (settingReads(setting, kept) ?? setting.default) : kept
  }
  return {
    /** What `settings.get` answers the code of a side: in an app, for the member signed in, and never a secret. */
    answers(side: Side, key: string, userId: string | undefined): SettingValue | undefined {
      if (side === 'server') return get(key, userId, userId)
      return secretIn(contributes, key) ? undefined : get(key, userId, MEMBER)
    },
    /** Whether the manifest requires any setting at all. */
    requires: declaredIn(contributes).some((one) => one.required === true),
    /** The first required setting that is empty for a call (SPEC.md, section 5): the server's, then a member's own
     * (`userId`'s; in an app, the one's signed in), then in an app this device's, each in the manifest's order. */
    lacks(side: Side, userId?: string): Lacking | undefined {
      const read = (key: string, scope: SettingScope) => {
        if (side === 'client') return get(key, undefined, MEMBER)
        return scope === 'user' ? get(key, userId, userId) : get(key, undefined, undefined)
      }
      for (const scope of scopesOf(side, userId)) {
        const empty = declaredIn(contributes).find((one) => one.required === true && one.scope === scope && isEmpty(read(String(one.key), scope)))
        if (empty) return { key: String(empty.key), scope }
      }
      return undefined
    },
    /** Keeps `value` under `key`: `userId`'s own when one is named, else everyone's. An empty text clears a required
     * setting, for which it is no value. */
    set(key: string, value: SettingValue | undefined, userId?: string): void {
      const kept = value === '' && declaredOf(contributes, key)?.required === true ? undefined : value
      const change: Changed = changed.get(key) ?? { members: new Map() }
      if (userId === undefined) change.everyone = { value: kept }
      else change.members.set(userId, kept)
      changed.set(key, change)
    },
  }
}

/** A required setting that is empty, and whose it is to fill in. */
export interface Lacking {
  readonly key: string
  readonly scope: SettingScope
}

/** Whose settings a call reads, in the order what is empty is named. */
const scopesOf = (side: Side, userId: string | undefined): readonly SettingScope[] => {
  if (side === 'client') return ['server', 'user', 'device']
  return userId === undefined ? ['server'] : ['server', 'user']
}

/** No value, or an empty text: 0 and false are values. */
const isEmpty = (value: SettingValue | undefined | null): boolean => value === undefined || value === null || value === ''

/** The parts of a declared setting the mock host reads. */
interface DeclaredSetting extends SettingTakes {
  readonly key?: unknown
  readonly scope?: unknown
  readonly required?: unknown
  readonly default?: SettingValue
}

/** The settings the manifest declares, in its order. */
function declaredIn(contributes: object | undefined): readonly DeclaredSetting[] {
  const declared = (contributes as { settings?: unknown } | undefined)?.settings
  return Array.isArray(declared) ? (declared as (DeclaredSetting | null)[]).filter((setting) => setting !== null) : []
}

/** The setting `key` as the manifest declares it, if it does. */
const declaredOf = (contributes: object | undefined, key: string): DeclaredSetting | undefined =>
  declaredIn(contributes).find((setting) => setting.key === key)

/** Whether the manifest declares `key` a secret, which no app's code is told of. */
function secretIn(contributes: object | undefined, key: string): boolean {
  return declaredOf(contributes, key)?.type === 'secret'
}

/** What an app tells its code of a save (sandboxes.ts's tellSettingChanged and followDeviceSettings): each save of
 * the member's own setting, the server's or this device's (`mine`), as `settings.get` answers then (`answered`: a
 * cleared setting its default, else no value); never a secret, nor another member's. */
function toldInApp(contributes: object | undefined, key: string, answered: SettingValue | undefined, mine: boolean): SettingChange | undefined {
  if (!mine || secretIn(contributes, key)) return undefined
  return { key, value: answered }
}

/** What the server tells its entry of a save (API 0.1.17; the server's raise_settings.go): a change of what
 * `settings.get` answers, before and after (a cleared setting answers its default), a secret's value too, which
 * the server entry reads, and a member's own with their id. A save that changed nothing tells nothing.
 * testdata/data/settings-changes.json holds this and the server to one table (conformance case 102). */
function toldOnServer(key: string, userId: string | undefined, before: SettingValue | undefined, after: SettingValue | undefined): SettingChange | undefined {
  if (before === after) return undefined
  return userId === undefined ? { key, value: after } : { key, value: after, userId }
}

/** A setting saved and not told yet: whose, and what `settings.get` answered before the first save. */
interface Owed {
  readonly key: string
  readonly userId?: string
  readonly before: SettingValue | undefined
}

/** Keeps a save, answering what it makes the code hear, in order. A save made while a required setting is empty for
 * its owner waits: the one that fills the last one in brings it along, each setting told once, with what it holds
 * then (the server's raise_settings.go). */
export function createSaves(side: Side, settings: ReturnType<typeof createSettings>, contributes: object | undefined) {
  const owed = new Map<string, Owed>()
  // What settings.get answers the code told: in an app the member signed in, on the server the member named.
  const answers = (key: string, userId: string | undefined) => settings.answers(side, key, userId)
  const told = ({ key, userId, before }: Owed): SettingChange | undefined => {
    if (side === 'server') return toldOnServer(key, userId, before, answers(key, userId))
    return toldInApp(contributes, key, answers(key, userId), userId === undefined || userId === MEMBER)
  }
  return (key: string, value: SettingValue | undefined, userId?: string): SettingChange[] => {
    const id = `${userId ?? ''} ${key}`
    if (!owed.has(id)) owed.set(id, { key, userId, before: answers(key, userId) })
    settings.set(key, value, userId)
    const now = [...owed].filter(([, save]) => settings.lacks(side, save.userId) === undefined)
    for (const [due] of now) owed.delete(due)
    return now.flatMap(([, save]) => told(save) ?? [])
  }
}
