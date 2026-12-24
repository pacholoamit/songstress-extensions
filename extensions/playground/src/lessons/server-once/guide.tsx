/** @jsxImportSource songstress/ui/server */
// The lesson in the guide: the server's page itself, opened from here, its
// switch running the same command, which tells this page, under the sheet,
// to draw again. The switch starts off, so a second run that ended off went
// on, then off.

import { Button, Stack, Text } from 'songstress/ui'
import { readKept } from '../../kit/guide/kept'
import { guideDo } from '../../kit/guide/press'
import type { GuidePart } from '../../kit/types'
import type { Kept } from './example'

export const guide: GuidePart<Kept | undefined> = {
  rows: [0, 1],
  read: (userId) => readKept<Kept>('server-once', userId),
  met: (kept) => (kept && kept.runs >= 2 && !kept.value ? [1] : []),
  Try: ({ kept }) => (
    <Stack gap="small">
      <Button title="Open the server’s page" icon="server" onPress={guideDo('server-once', 'open')} />
      <Text tone="muted">{kept ? `Runs of the command: ${kept.runs}, the last with ${kept.value}` : 'The command has not run yet'}</Text>
    </Stack>
  ),
  presses: { open: { row: 0, then: () => ({ type: 'navigate', to: { page: 'server-once' }, present: 'sheet' }) } },
  walk: [
    { visit: 'Open the server’s page', steps: [{ change: 'Loud, on the server', to: true }, { change: 'Loud, on the server', to: false }] },
    { expect: 'text', text: 'Runs of the command: 2, the last with false' },
    { expect: 'done' },
  ],
}
