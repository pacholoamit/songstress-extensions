// #region example
import type { Action } from 'songstress/client'
import { List, ListItem, Stack, TextInput, useState } from 'songstress/ui'

// What Songstress does with each part of an extension: while a setting it
// requires is empty, and once it is filled in.
const PARTS = [
  { part: 'A page or a panel', empty: 'Names the setting, with the way to it',
    filled: 'Drawn' },
  { part: 'A status item or an overlay', empty: 'Not drawn',
    filled: 'Drawn' },
  { part: 'A command', empty: 'Not run, and the person is told why',
    filled: 'Runs' },
  { part: 'A hook', empty: 'The event passes by',
    filled: 'Hears what happens from then on' },
  { part: 'A job', empty: 'Waits', filled: 'What waited runs' },
  { part: 'A source', empty: 'Not asked', filled: 'Asked' },
  { part: 'A route', empty: 'Answers 409, needs-setup', filled: 'Answers' },
  { part: 'Client code', empty: 'Not started',
    filled: 'Started when it is needed' },
]

export function Example({ onFill }: { onFill?: () => Action | void }) {
  const [account, setAccount] = useState('')
  const filled = account !== ''
  return (
    <Stack gap="small">
      <TextInput label="Account" value={account} placeholder="ana"
        onChange={(typed) => {
          setAccount(typed)
          return typed === '' ? undefined : onFill?.()
        }} />
      <List title={filled ? 'Once it is filled in' : 'While it is empty'}>
        {PARTS.map(({ part, empty, filled: then }) => (
          <ListItem key={part} id={part} title={part}
            subtitle={filled ? then : empty} />
        ))}
      </List>
    </Stack>
  )
}
// #endregion
