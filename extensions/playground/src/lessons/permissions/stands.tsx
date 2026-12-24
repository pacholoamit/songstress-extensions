// #region example
import { type PermissionName, songstress } from 'songstress/client'
import { Badge, List, ListItem, useAsync } from 'songstress/ui'

const STANDS = {
  granted: { text: 'Allowed', tone: 'success' },
  'ask-member': { text: 'Waits for your yes', tone: 'warning' },
  'ask-admin': { text: 'Waits for your admin', tone: 'warning' },
} as const

type Asked = Record<string, { reason: string }>

// What the manifest asks for, each with its reason and where it stands for
// the member signed in here, asked each time the list shows.
export function Stands({ asked }: { asked: Asked }) {
  const now = useAsync(() => songstress.host.permissions(), [])
  return (
    <List>
      {Object.entries(asked).map(([name, { reason }]) => {
        const stands = now.data?.[name as PermissionName]
        const badge = stands ? STANDS[stands] : undefined
        return (
          <ListItem id={`asks-${name}`} title={name} subtitle={reason}
            trailing={badge && <Badge text={badge.text} tone={badge.tone} />} />
        )
      })}
    </List>
  )
}
// #endregion
