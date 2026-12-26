// #region example
import { API_PERMISSIONS } from 'songstress'
import type { Action, PermissionName as Needs } from 'songstress/client'
import { HOOK_PERMISSIONS } from 'songstress/manifest'
import { List, ListItem } from 'songstress/ui'

export type Side = 'server' | 'client'
export type Who = keyof typeof SAYS

// Each call of a side, and each hook, with the permission it needs.
export const needsOf = (side: Side) => [
  ...Object.entries(API_PERMISSIONS[side])
    .filter(([call]) => !call.startsWith('hooks.')),
  ...Object.entries(HOOK_PERMISSIONS[side])
    .map(([hook, needs]) => [`hooks.${hook}`, needs] as const),
]

// The six a member grants for themselves, once the admin allowed them.
const MEMBER = ['listening.read', 'listening.history',
  'listening.playlists', 'library.write', 'library.acquire', 'player.control']
const SAYS = {
  nobody: 'Needs nothing',
  install: 'listed when it is installed, with no question',
  admin: 'your server’s admin allows it',
  member: 'each member says yes, for themselves',
}
export function whoOf(needs: Needs | null): Who {
  if (needs === null) return 'nobody'
  if (needs === 'storage' || needs === 'secrets') return 'install'
  return MEMBER.includes(needs) ? 'member' : 'admin'
}
const say = (needs: Needs | null) =>
  needs ? `Needs ${needs}: ${SAYS[whoOf(needs)]}` : SAYS.nobody

type Props = { side: Side, query: string, onPick?: (who: Who) => Action | void }
export function Example({ side, query, onPick }: Props) {
  const found = needsOf(side).filter(([call]) => call.includes(query))
  return (
    <List emptyTitle={`No ${side} call holds “${query}”`}>
      {found.slice(0, 6).map(([call, needs]) => (
        <ListItem id={call} title={call} subtitle={say(needs)}
          onPress={() => onPick?.(whoOf(needs))} />
      ))}
    </List>
  )
}
// #endregion
