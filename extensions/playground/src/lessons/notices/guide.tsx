/** @jsxImportSource songstress/ui/server */
// The lesson in the guide: a notice is an action, so the server's page sends
// the same one, and its "Answer it" runs the same command, which tells this
// page to draw again (a notice's button draws none). Telling one from code
// needs client code: that row says where it runs.

import { Button, Stack, Text } from 'songstress/ui'
import { readKept } from '../../kit/guide/kept'
import type { GuidePart } from '../../kit/types'
import { type Answered, answeredLine } from './answered'
import { notice } from './example'

export const guide: GuidePart<Answered | undefined> = {
  rows: [0],
  read: (userId) => readKept<Answered>('notices', userId),
  met: (answered) => (answered ? [0] : []),
  Try: ({ kept }) => (
    <Stack gap="small">
      <Button title="Send a notice" icon="notification" onPress={notice('info')} />
      <Text tone="muted">{answeredLine(kept)}</Text>
    </Stack>
  ),
  walk: [{ press: 'Send a notice' }, { press: 'Answer it' }, { expect: 'text', text: 'Answered an info notice, by an action' }],
}
