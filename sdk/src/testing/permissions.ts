// `host.permissions` as every host answers it (API 0.1.17): the golden table
// testdata/data/permissions.json holds the mock host to it, and the server
// reads the same table. And what the mock host holds of the grants: the
// admin's and each member's own yeses, as createMockHost's `granted` and
// `library.yes` set them and host.setGranted changes them.

import type { HostPermissions, PermissionState } from '../api/index'
import type { PermissionName } from '../manifest/schema'

/** The permissions each member grants for themselves, once the admin allowed them (SPEC.md, section 8). */
export const MEMBER_GRANTED: readonly PermissionName[] = [
  'listening.read',
  'listening.playlists',
  'listening.history',
  'library.write',
  'library.acquire',
  'player.control',
]

/** The same on a server before API 0.1.18, where the admin's grant of `player.control` was every member's. */
export const MEMBER_GRANTED_BEFORE_0118 = MEMBER_GRANTED.filter((name) => name !== 'player.control')

/** Where each permission `asked` stands: `ask-admin` when the admin has not granted it; `ask-member` when it is one
 * a member grants (`theirs`) and `said` (the member's own yeses; undefined when no member is named) does not hold it;
 * otherwise `granted`. */
export function permissionStates(
  asked: readonly string[],
  granted: (name: string) => boolean,
  said: ((name: string) => boolean) | undefined,
  theirs: readonly string[] = MEMBER_GRANTED,
): HostPermissions {
  const states: Record<string, PermissionState> = {}
  for (const name of asked) {
    if (!granted(name)) states[name] = 'ask-admin'
    else if (theirs.includes(name) && said?.(name) !== true) states[name] = 'ask-member'
    else states[name] = 'granted'
  }
  return states
}

/** The grants the mock host holds: the admin's (`granted`; left out, every permission asked for) and each member's
 * own yeses (`yes`; left out, every member said yes to everything) to those a member grants (`theirs`), changed by
 * host.setGranted. */
export function createGrants(
  granted: readonly string[] | undefined,
  yes: Readonly<Record<string, readonly string[]>> | undefined,
  theirs: readonly string[] = MEMBER_GRANTED,
) {
  let admin = granted
  const said = new Map<string, readonly string[]>(Object.entries(yes ?? {}))
  const grants = (permission: string): boolean => admin === undefined || admin.includes(permission)
  /** Whether `userId` said yes to `permission`: a member left out said yes to everything only when no yeses were named. */
  const yesTo = (userId: string, permission: string): boolean => {
    const theirs = said.get(userId)
    return theirs === undefined ? yes === undefined : theirs.includes(permission)
  }
  return {
    grants,
    yesTo,
    /** Whether code that runs for `userId` holds `permission`: the admin's grant and, for one a member grants, their
     * yes (what an app's code runs with). */
    holds: (permission: string, userId: string): boolean => grants(permission) && (!theirs.includes(permission) || yesTo(userId, permission)),
    /** Where each permission `asked` stands (permissionStates), for `userId` or for no member. */
    states: (asked: readonly string[], userId: string | undefined): HostPermissions =>
      permissionStates(asked, grants, userId === undefined ? undefined : (name) => yesTo(userId, name), theirs),
    /** Sets the admin's grants, or with `userId` that member's yeses: whether any of `asked` (of a member's, those
     * they grant) stands otherwise now. A list that names what was granted already changes nothing. */
    set(permissions: readonly string[], userId: string | undefined, asked: readonly string[]): boolean {
      const stands = (name: string) => (userId === undefined ? grants(name) : yesTo(userId, name))
      const moving = userId === undefined ? asked : asked.filter((name) => theirs.includes(name))
      const before = moving.map(stands)
      if (userId === undefined) admin = [...permissions]
      else said.set(userId, [...permissions])
      return moving.some((name, at) => stands(name) !== before[at])
    },
  }
}

/** The grants a mock host holds (createGrants). */
export type Grants = ReturnType<typeof createGrants>
