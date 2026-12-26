// #region example
import type { Action, PermissionName } from 'songstress/client'
import { songstress } from 'songstress/client'
import { Badge, Button, List, ListItem, Stack, useAsync } from 'songstress/ui'

// Where a member says yes, or takes it back: Settings ▸ Privacy, at what
// this extension asks. It opens the page; the answer is the member's.
const OPEN_PRIVACY: Action =
  { type: 'navigate', to: { extension: 'privacy' } }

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
    <Stack gap="small">
      <List>
        {Object.entries(asked).map(([name, { reason }]) => {
          const stands = now.data?.[name as PermissionName]
          const say = stands ? STANDS[stands] : undefined
          return (
            <ListItem id={`asks-${name}`} title={name} subtitle={reason}
              trailing={say && <Badge text={say.text} tone={say.tone} />} />
          )
        })}
      </List>
      <Button title="Open Privacy" emphasis="secondary"
        onPress={OPEN_PRIVACY} />
    </Stack>
  )
}
// #endregion
