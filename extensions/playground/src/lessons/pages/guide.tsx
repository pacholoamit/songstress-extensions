/** @jsxImportSource songstress/ui/server */
// The lesson in the guide: the same practice page, opened by an action as a
// page and as a sheet. Its renderer keeps how it was opened (seen.ts), which
// meets the rows, and tells this page, under the sheet, to draw again.
// Opened from here, its way back is the guide's lesson page (params.back).

import type { Action } from 'songstress'
import { Button, HStack, Stack, Text } from 'songstress/ui'
import { readKept } from '../../kit/guide/kept'
import type { GuidePart } from '../../kit/types'
import type { Seen } from './seen'

const open = (as: 'page' | 'sheet'): Action => ({
  type: 'navigate',
  to: { page: 'screen', params: { lesson: 'pages', as, back: 'guide-lesson' } },
  present: as,
})

export const guide: GuidePart<Seen | undefined> = {
  rows: [0, 1],
  read: (userId) => readKept<Seen>('pages', userId),
  met: (seen) => (['page', 'sheet'] as const).flatMap((as, row) => (seen?.as?.includes(as) ? [row] : [])),
  Try: ({ kept }) => (
    <Stack gap="small">
      <HStack gap="small" wrap>
        <Button title="Open as a page" icon="list" onPress={open('page')} />
        <Button title="Open as a sheet" emphasis="secondary" onPress={open('sheet')} />
      </HStack>
      <Text tone="muted">{kept?.as ? `The renderer was opened as: ${kept.as.join(', ')}` : 'The renderer has not been asked yet'}</Text>
    </Stack>
  ),
  walk: [
    { visit: 'Open as a page', steps: [{ press: 'Back to the lesson' }] },
    { visit: 'Open as a sheet', steps: [{ expect: 'text', text: 'Close this sheet to go back.' }] },
    { expect: 'text', text: 'The renderer was opened as: page, sheet' },
    { expect: 'done' },
  ],
}
