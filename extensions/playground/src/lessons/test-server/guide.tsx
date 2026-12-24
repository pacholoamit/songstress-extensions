/** @jsxImportSource songstress/ui/server */
// The lesson in the guide: the two tests' commands, each copied by the
// guide's own command, which meets its row.

import { Button, Stack, Text } from 'songstress/ui'
import { guideDo } from '../../kit/guide/press'
import type { GuidePart } from '../../kit/types'
import { commandFor, type Part, TESTS } from './tests'

const PARTS: readonly { part: Part; title: string }[] = [
  { part: 'job', title: 'Copy the job test’s command' },
  { part: 'route', title: 'Copy the route test’s command' },
]

export const guide: GuidePart<undefined> = {
  rows: [0, 1],
  read: async () => undefined,
  met: () => [],
  Try: () => (
    <Stack gap="medium">
      {PARTS.map(({ part, title }) => (
        <Stack key={part} gap="small">
          <Text>{`It ${TESTS[part]}.`}</Text>
          <Text style="code">{commandFor(part)}</Text>
          <Button title={title} icon="copy" onPress={guideDo('test-server', part)} />
        </Stack>
      ))}
    </Stack>
  ),
  presses: Object.fromEntries(PARTS.map(({ part }, row) => [part, { row, then: () => ({ type: 'copy', text: commandFor(part) }) }])),
  walk: [{ press: 'Copy the job test’s command' }, { press: 'Copy the route test’s command' }, { expect: 'done' }],
}
