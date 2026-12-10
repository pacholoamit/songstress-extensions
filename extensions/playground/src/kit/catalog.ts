// The lessons as the app's pages run them: each with its live part, and
// whether that part runs in the app it is open in. The course's order, its
// search and its navigation are kit/course.ts, which the guide shares.

import type { ClientInfo } from 'songstress/client'
import { LESSONS } from '../lessons/index'
import type { LessonMeta } from './types'

/** The written lessons, in course order, with their live parts. */
export { LESSONS }

/** A lesson by its id. */
export const lessonOf = (id: string | undefined) => LESSONS.find((lesson) => lesson.id === id)

/** Whether a lesson's live part runs in this app. */
export function runsHere(lesson: Pick<LessonMeta, 'runs' | 'capability'>, client: ClientInfo): boolean {
  if (!client.capabilities.clientCode) return false
  const where = client.platform === 'web' ? 'web' : client.platform === 'desktop' ? 'mac' : 'phone'
  return lesson.runs[where] && (lesson.capability === undefined || client.capabilities[lesson.capability] === true)
}
