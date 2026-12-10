/** @jsxImportSource songstress/ui/server */
// The lesson in the guide: the button's action runs the same command, which
// keeps its sum and its source for the member. Adding from code needs client
// code (`commands.execute`): that row says where it runs.

import { Button, Stack, Text } from 'songstress/ui'
import { readKept } from '../../kit/guide/kept'
import type { GuidePart } from '../../kit/types'
import type { Ran } from './example'

export const guide: GuidePart<Ran | undefined> = {
  rows: [1],
  read: (userId) => readKept<Ran>('commands', userId),
  met: (ran) => (ran?.source === 'action' ? [1] : []),
  Try: ({ kept }) => (
    <Stack gap="small">
      <Button title="Add 3 and 4 by an action" emphasis="secondary" onPress={{ type: 'invoke', command: 'commands-add', input: { a: 3, b: 4 } }} />
      <Text tone="muted">{kept ? `Last run: ${kept.sum}, source "${kept.source}"` : 'The command has not run yet'}</Text>
    </Stack>
  ),
  walk: [{ press: 'Add 3 and 4 by an action' }, { expect: 'text', text: 'Last run: 7, source "action"' }],
}
