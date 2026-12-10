// The guide's live parts (src/lessons/guides.ts) as its pages and commands
// look them up: by a lesson's id, its own entries only, whatever a page sent.

import { GUIDES } from '../../lessons/guides'
import { courseLesson } from '../course'
import { isOwnKey } from '../guards'
import type { GuidePart, GuidePress, LessonData } from '../types'

/** A lesson's live part in the guide; none for a lesson without one, or a name no lesson has. */
export const partOf = (id: unknown): GuidePart | undefined => (typeof id === 'string' && isOwnKey(GUIDES, id) ? GUIDES[id] : undefined)

/** The lesson and the press a guide-do input names; none unless both are a live part's own. */
export function pressOf(input: { lesson?: unknown; press?: unknown } | undefined): { lesson: LessonData; press: GuidePress } | undefined {
  const lesson = courseLesson(input?.lesson)
  const presses = partOf(input?.lesson)?.presses
  const name = input?.press
  if (!lesson || !presses || typeof name !== 'string' || !isOwnKey(presses, name)) return undefined
  return { lesson, press: presses[name] }
}
