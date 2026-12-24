// What Playground may do for the member now, so a lesson whose permission is
// missing says so and how to allow it, never an error.

import { type Action, type PermissionName, songstress } from 'songstress/client'
import manifest from '../../songstress.json'

/** Where a permission stands for the member: allowed, waiting for their yes, or for the admin's. */
export type Grant = 'granted' | 'ask-member' | 'ask-admin'

/** Each permission the manifest asks for, as it stands. */
export type Grants = Partial<Record<PermissionName, Grant>>

/** Where each permission Playground asks for stands for the member signed in, as Songstress answers it now. */
export const readGrants = (): Promise<Grants> => songstress.host.permissions()

/**
 * SEAM G2: the extension's own pages are places to go since API 0.1.17,
 * `{ extension: 'settings' }` (the member's: their settings and sign-in) and
 * `{ extension: 'manage' }` (the admin's). A member's yes is in Settings ▸
 * Privacy in every app, which no action opens. The guide's ruling keeps the
 * place in words and the callout with no button; each becomes
 * `{ type: 'navigate', to: { extension: ... } }` when that ruling changes.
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

/** Whether a call was refused for a permission Playground may not use now (`error.code`, never `instanceof`). */
export const refusedFor = (error: unknown): boolean => (error as { code?: unknown } | null)?.code === 'permission-denied'

/** Why Playground asks for a permission, as the member read it when asked. */
export function reasonOf(name: PermissionName): string {
  const asked = (manifest.permissions as Record<string, { reason?: string } | undefined>)[name]
  return asked?.reason ?? ''
}
