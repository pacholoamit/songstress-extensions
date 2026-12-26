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

/** Settings ▸ Privacy, at what Playground asks of the member: where they say yes, or take it back (API 0.1.18). An
 * app before it opens nothing, so the words beside a press of it name the place too. The admin's place is in words
 * alone: `{ extension: 'manage' }` opens nothing for a member who is no admin, and no code is told who is one. */
export const OPEN_PRIVACY: Action = { type: 'navigate', to: { extension: 'privacy' } }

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
