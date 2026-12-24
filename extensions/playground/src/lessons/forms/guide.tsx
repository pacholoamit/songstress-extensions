/** @jsxImportSource songstress/ui/server */
// The lesson in the guide: the same practice form, a page of the server's,
// opened from here; its Send runs the same command, form-done, which keeps
// what was sent, meets the second row and tells this page, under the form's
// sheet, to draw again.

import { Button, Stack, Text } from 'songstress/ui'
import { readKept } from '../../kit/guide/kept'
import { guideDo } from '../../kit/guide/press'
import type { GuidePart } from '../../kit/types'
import type { Sent } from './example'

export const guide: GuidePart<Sent | undefined> = {
  rows: [0, 1],
  read: (userId) => readKept<Sent>('forms', userId),
  met: (sent) => (sent?.source === 'form' ? [1] : []),
  Try: ({ kept }) => (
    <Stack gap="small">
      <Button title="Open the practice form" icon="edit" onPress={guideDo('forms', 'open')} />
      {kept ? (
        <Text style="code">{Object.entries(kept.values).map(([name, value]) => `${name}: ${JSON.stringify(value)}`).join('\n')}</Text>
      ) : (
        <Text tone="muted">Nothing sent yet</Text>
      )}
    </Stack>
  ),
  presses: { open: { row: 0, then: () => ({ type: 'navigate', to: { page: 'form' }, present: 'sheet' }) } },
  walk: [
    { visit: 'Open the practice form', steps: [{ type: 'Name', text: 'Late drives' }, { change: 'Shuffle', to: false }, { press: 'Send' }] },
    { expect: 'text', text: 'name: "Late drives"' },
    { expect: 'done' },
  ],
}
