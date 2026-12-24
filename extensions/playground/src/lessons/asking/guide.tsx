/** @jsxImportSource songstress/ui/server */
// The lesson in the guide: the same three questions (Asking.tsx), asked in
// Songstress's own way and answered by the same commands; what they kept
// meets the rows when the page is drawn.

import { readKept } from '../../kit/guide/kept'
import type { GuidePart } from '../../kit/types'
import { Asking, metBy } from './Asking'
import { lesson } from './lesson'
import type { Asked } from './server'

export const guide: GuidePart<Asked | undefined> = {
  rows: [0, 1, 2],
  read: (userId) => readKept<Asked>('asking', userId),
  met: metBy,
  Try: ({ kept }) => <Asking asked={kept} />,
  walk: lesson.test,
}
