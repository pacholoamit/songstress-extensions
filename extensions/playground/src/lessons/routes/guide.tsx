/** @jsxImportSource songstress/ui/server */
// The lesson in the guide: the command, with the name the member writes when
// asked, copied by the guide's own command (which meets the first row), and
// what the route kept when a terminal called it, which meets the second when
// this page is drawn again.

import { Button, Stack, Text } from 'songstress/ui'
import { readKept } from '../../kit/guide/kept'
import { guideAsk } from '../../kit/guide/press'
import type { GuidePart } from '../../kit/types'
import { commandFor, type Heard, heardLine } from './example'

export const guide: GuidePart<Heard | undefined> = {
  rows: [0, 1],
  read: (userId) => readKept<Heard>('routes', userId),
  met: (heard) => (heard ? [1] : []),
  Try: ({ kept }) => (
    <Stack gap="small">
      <Button title="Copy the command" icon="copy" onPress={guideAsk('routes', 'copy', { title: 'Your name', placeholder: 'there' })} />
      <Text tone="muted">{heardLine(kept ?? null)}</Text>
    </Stack>
  ),
  presses: { copy: { row: 0, then: (name) => ({ type: 'copy', text: commandFor(name?.trim() || 'there') }) } },
  walk: [
    { press: 'Copy the command' },
    { answer: 'Ana' },
    { api: 'GET', path: '/hello/Ana', has: 'Ana' },
    { press: 'Refresh' },
    { expect: 'text', text: 'last as hello, Ana' },
    { expect: 'done' },
  ],
}
