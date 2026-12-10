// What Playground may do for the member now, so a lesson whose permission is
// missing says so and how to allow it, never an error.

import { type Action, type PermissionName, songstress } from 'songstress/client'
import manifest from '../../songstress.json'

/** Where a permission stands for the member: allowed, waiting for their yes, or for the admin's. */
export type Grant = 'granted' | 'ask-member' | 'ask-admin'

/** Each permission the manifest asks for, as it stands. */
export type Grants = Partial<Record<PermissionName, Grant>>

/**
 * SEAM G1 (API 0.1.17): `songstress.host.permissions()` answers Playground's
 * own grants for the member signed in. Until the SDK has it, nothing is known
 * and no lesson shows the callout; then this becomes
 * `() => songstress.host.permissions()`, read each time a lesson shows.
 */
export async function readGrants(): Promise<Grants | undefined> {
  return undefined
}

/**
 * Until G1, what the server itself met: the permissions its own registers were
 * refused for (providers, jobs, routes), each the admin's to allow, from the
 * command grants-refused (kit/refused.ts). Nothing when it cannot be asked.
 */
export async function readRefused(): Promise<Grants | undefined> {
  try {
    return refusedGrants((await songstress.commands.execute<PermissionName[]>('grants-refused')) ?? [])
  } catch {
    return undefined
  }
}

/** The permissions the server's own registers were refused for, each the admin's to allow: the client asks the
 * server for them (readRefused), the guide's server code has them at hand (kit/guards.ts `refusedHere`). */
export const refusedGrants = (refused: readonly PermissionName[]): Grants => Object.fromEntries(refused.map((name) => [name, 'ask-admin'] as const))

/**
 * SEAM G2 (API 0.1.17): a Destination for the extension's own pages,
 * `{ extension: 'settings' }` (the member's: their yeses) and
 * `{ extension: 'manage' }` (the admin's). Until the SDK has them the callout
 * names the place in words and has no button.
 */
export const OPEN_SETTINGS: Action | undefined = undefined
export const OPEN_MANAGE: Action | undefined = undefined

/** The first permission a lesson needs that the member cannot use now, and who must allow it. */
export function lacking(needs: readonly PermissionName[] | undefined, grants: Grants | undefined): { name: PermissionName; who: 'member' | 'admin'; reason: string } | undefined {
  if (!needs || !grants) return undefined
  for (const name of needs) {
    const grant = grants[name]
    if (grant === undefined || grant === 'granted') continue
    return { name, who: grant === 'ask-member' ? 'member' : 'admin', reason: reasonOf(name) }
  }
  return undefined
}

/** The permissions each member says yes to for themselves, once the admin allowed them; the admin grants the rest. */
const MEMBERS_OWN: readonly PermissionName[] = ['listening.read', 'listening.history', 'listening.playlists', 'library.write', 'library.acquire']

/** Who allows a permission: the member, for themselves, or the server's admin. */
export const whoGrants = (name: PermissionName): 'member' | 'admin' => (MEMBERS_OWN.includes(name) ? 'member' : 'admin')

/** Whether a call was refused for a permission Playground may not use now (`error.code`, never `instanceof`). */
export const refusedFor = (error: unknown): boolean => (error as { code?: unknown } | null)?.code === 'permission-denied'

/** Why Playground asks for a permission, as the member read it when asked. */
export function reasonOf(name: PermissionName): string {
  const asked = (manifest.permissions as Record<string, { reason?: string } | undefined>)[name]
  return asked?.reason ?? ''
}
