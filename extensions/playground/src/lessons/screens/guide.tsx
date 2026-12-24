/** @jsxImportSource songstress/ui/server */
// The lesson in the guide: the same practice page, opened as each kind of
// screen. Its renderer keeps the kinds it answered and whether the app asked
// a list for more (pages/seen.ts), which meets the rows when this page is
// drawn again. Opened from here, its way back is the guide's lesson page.

import { Button, HStack, Stack, Text } from 'songstress/ui'
import { readKept } from '../../kit/guide/kept'
import type { GuidePart } from '../../kit/types'
import type { Seen } from '../pages/seen'
import type { Kind } from './example'

const KINDS: readonly { kind: Kind; title: string }[] = [
  { kind: 'list', title: 'Open a list' },
  { kind: 'grid', title: 'Open a grid' },
  { kind: 'tree', title: 'Open a tree' },
  { kind: 'detail', title: 'Open a detail' },
]

export const guide: GuidePart<Seen | undefined> = {
  rows: [0, 1],
  read: (userId) => readKept<Seen>('screens', userId),
  met: (seen) => [...((seen?.kinds?.length ?? 0) >= 3 ? [0] : []), ...(seen?.more ? [1] : [])],
  Try: ({ kept }) => (
    <Stack gap="small">
      <HStack gap="small" wrap>
        {KINDS.map(({ kind, title }) => (
          <Button key={kind} title={title} emphasis="secondary" onPress={{ type: 'navigate', to: { page: 'screen', params: { lesson: 'screens', kind, back: 'guide-lesson' } } }} />
        ))}
      </HStack>
      <Text tone="muted">{kept?.kinds?.length ? `Opened so far: ${kept.kinds.join(', ')}` : 'Nothing opened yet'}</Text>
    </Stack>
  ),
  walk: [
    { visit: 'Open a list', more: true, steps: [{ expect: 'text', text: 'Slow Sunday' }] },
    { visit: 'Open a grid', steps: [{ press: 'Back to the lesson' }] },
    { visit: 'Open a tree', steps: [{ press: 'Back to the lesson' }] },
    { expect: 'text', text: 'Opened so far: list, grid, tree' },
    { expect: 'done' },
  ],
}
