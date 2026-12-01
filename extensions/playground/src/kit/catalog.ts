// The course as the pages walk it: where a lesson stands, what comes before
// and after it, what is next for the member, and what a search finds.

import type { Action, ClientInfo } from 'songstress/client'
import { LESSONS } from '../lessons/index'
import { TRACKS } from '../lessons/tracks'
import type { Finished } from './progress'
import type { Lesson, Track } from './types'

/** The written lessons, in course order. */
export { LESSONS }

/** A lesson by its id. */
export const lessonOf = (id: string | undefined) => LESSONS.find((lesson) => lesson.id === id)

/** The track a lesson is in. */
export const trackOf = (lesson: Pick<Lesson, 'track'>) => TRACKS.find((track) => track.id === lesson.track) as Track

/** Its place in its track, counting the lessons not written yet: "1 of 8". */
export function placeOf(lesson: Lesson): { track: Track; index: number; count: number } {
  const track = trackOf(lesson)
  return { track, index: track.lessons.indexOf(lesson.id) + 1, count: track.lessons.length }
}

/** The written lessons on either side. */
export function neighbours(lesson: Lesson): { previous?: Lesson; next?: Lesson } {
  const at = LESSONS.indexOf(lesson)
  return { previous: LESSONS[at - 1], next: LESSONS[at + 1] }
}

/** The first lesson not finished, in course order. */
export const nextUnfinished = (done: Readonly<Record<string, Finished>>) => LESSONS.find((lesson) => !done[lesson.id])

/** Each track with its written lessons; a track with none is left out. */
export const tracksWritten = () =>
  TRACKS.map((track) => ({ track, lessons: LESSONS.filter((lesson) => lesson.track === track.id) })).filter((entry) => entry.lessons.length > 0)

/** The lessons whose title, or a name of what they teach, holds the words searched. */
export function search(query: string): Lesson[] {
  const words = query.trim().toLowerCase()
  if (words === '') return []
  return LESSONS.filter((lesson) => lesson.title.toLowerCase().includes(words) || lesson.covers.some((name) => name.toLowerCase().includes(words)))
}

/** The action that opens a lesson. */
export const openLesson = (lesson: Pick<Lesson, 'id'>): Action => ({ type: 'navigate', to: { page: 'lesson', params: { lesson: lesson.id } } })

/** The action that opens Home. */
export const openHome: Action = { type: 'navigate', to: { page: 'home' } }

/** Whether a lesson's live part runs in this app. */
export function runsHere(lesson: Lesson, client: ClientInfo): boolean {
  if (!client.capabilities.clientCode) return false
  const where = client.platform === 'web' ? 'web' : client.platform === 'desktop' ? 'mac' : 'phone'
  return lesson.runs[where] && (lesson.capability === undefined || client.capabilities[lesson.capability] === true)
}
