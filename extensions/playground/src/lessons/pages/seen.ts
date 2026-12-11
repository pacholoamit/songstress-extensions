// What the practice page's renderer saw, kept for the member under the key of
// the lesson that opened it (its `params.lesson`): how it was presented, the
// kinds of screen it answered, and whether the app asked for more rows. The
// lesson reads it back with `useStored`, live, whether it stayed open under a
// sheet or was opened again on the way back; the guide's lesson page, drawn
// by the server, is told to draw again.

import type { RenderContext } from 'songstress'
import { songstress } from 'songstress/server'

export interface Seen {
  /** How the page was opened: "page", "sheet". */
  as?: string[]
  /** The kinds of screen answered: "list", "grid", "tree", "detail". */
  kinds?: string[]
  /** The app asked for the rows after the first ones. */
  more?: boolean
}

/** The lessons that open the practice page. */
const OPENERS = ['pages', 'screens']

const joined = (list: string[] | undefined, value: string | undefined) =>
  value === undefined || list?.includes(value) ? list : [...(list ?? []), value]

/** Keeps what this render saw, when it is new. */
export async function noteSeen({ params, cursor, userId }: RenderContext): Promise<void> {
  const lesson = params.lesson
  if (lesson === undefined || !OPENERS.includes(lesson)) return
  const key = `lesson/${lesson}`
  const was = (await songstress.storage.get<Seen>(key, { userId })) ?? {}
  const next: Seen = {
    as: joined(was.as, params.as ?? 'page'),
    kinds: joined(was.kinds, params.kind ?? 'detail'),
    more: was.more === true || cursor !== undefined,
  }
  if (JSON.stringify(next) === JSON.stringify(was)) return
  await songstress.storage.set(key, next, { userId })
  await songstress.ui.refresh({ page: 'guide-lesson' }, { userId })
}
