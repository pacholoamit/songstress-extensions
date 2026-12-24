// The text of the code each lesson shows, as the server entry alone holds it
// (src/lessons/sources.ts, each file read with ?raw as it is built from): the
// guide's lesson page draws it, and the command code-read answers it to the
// app's lesson page (kit/codeRead.ts). Only the server entry imports this, so
// the package carries the text once.

import { SOURCES } from '../lessons/sources'
import { courseLesson } from './course'
import { isOwnKey } from './guards'
import { shownOf, tabId } from './region'

/** What a lesson's code tab shows of its file (kit/region.ts `shownOf`); none for a lesson, or a tab, it has not. */
export function shownText(lessonId: unknown, tab: unknown): string | undefined {
  const lesson = courseLesson(lessonId)
  const part = lesson?.code.find((each) => tabId(each) === tab)
  if (!lesson || !part || !isOwnKey(SOURCES, lesson.id)) return undefined
  const files = SOURCES[lesson.id] ?? {}
  return isOwnKey(files, part.file) ? shownOf(part, files[part.file] ?? '') : undefined
}
