// The member's progress through the course: a stored store, so it is kept in
// their part of Playground's store under the key "progress" and is live on
// every surface and every device of theirs at once. Server code reads and
// writes the same key (the Routes lesson's GET /progress, the guide's pages);
// it carries `$version: 1`. What meeting a row does is kit/met.ts, the guide's
// rule too.

import type { Platform } from 'songstress/client'
import { createStoredStore } from 'songstress/ui'
import { forgetting, meeting, START } from './met'
import type { LessonMeta } from './types'

export const progress = createStoredStore(
  'progress',
  START,
  (set, get) => ({
    /** Marks a row met; answers true when that finished the lesson. */
    meet(lesson: Pick<LessonMeta, 'id' | 'do'>, row: number, on: Platform): boolean {
      const { now, finishes } = meeting(get(), lesson, [row], on)
      if (now) set(now)
      return finishes
    },
    /** Forgets one lesson: its rows and its Done ("Do it again"). */
    again(id: string): void {
      set(forgetting(get(), id))
    },
    /** Forgets every lesson. */
    reset(): void {
      set(START)
    },
  }),
  { version: 1 },
)
