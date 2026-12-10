/** @jsxImportSource songstress/ui/server */
// The lesson in the guide: the same members (Members.tsx), read by the same
// command, users-read; what it kept meets the rows when the page is drawn.

import { readKept } from '../../kit/guide/kept'
import type { GuidePart } from '../../kit/types'
import { lesson } from './lesson'
import { Members, metBy } from './Members'
import type { Read } from './server'

export const guide: GuidePart<Read | undefined> = {
  rows: [0, 1],
  read: (userId) => readKept<Read>('users', userId),
  met: metBy,
  Try: ({ kept }) => <Members kept={kept} />,
  walk: lesson.test,
}
