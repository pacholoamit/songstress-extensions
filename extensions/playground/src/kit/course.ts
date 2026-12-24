// The course as both entries walk it: where a lesson stands, what comes before
// and after it, what is next for the member, what a search finds, and the
// actions that open Home and a lesson, in the app's pages or in the guide's.
// It reads the lessons' data alone (src/lessons/course.ts), never their live
// parts, so the server entry holds it without any client code.

import type { Action } from 'songstress'
import { COURSE } from '../lessons/course'
import { TRACKS } from '../lessons/tracks'
import type { Finished } from './met'
import type { Lesson, LessonData, Practice, Track } from './types'

/** Every written lesson's data, in course order. */
export { COURSE }

/** Where the pages are: the app's own (client code draws them), or the
 * guide's, which the server draws where client code does not run. */
export type Place = 'app' | 'guide'

const PAGES = {
  app: { home: 'home', lesson: 'lesson' },
  guide: { home: 'guide', lesson: 'guide-lesson' },
} as const

/** A lesson's data by its id; none for an id no lesson has. */
export const courseLesson = (id: unknown): LessonData | undefined => COURSE.find((lesson) => lesson.id === id)

/** The track a lesson is in. */
export const trackOf = (lesson: Pick<LessonData, 'track'>) => TRACKS.find((track) => track.id === lesson.track) as Track

/** Its place in its track, counting the lessons not written yet: "1 of 8". */
export function placeOf(lesson: LessonData): { track: Track; index: number; count: number } {
  const track = trackOf(lesson)
  return { track, index: track.lessons.indexOf(lesson.id) + 1, count: track.lessons.length }
}

/** The written lessons on either side. */
export function neighbours(lesson: Pick<LessonData, 'id'>): { previous?: LessonData; next?: LessonData } {
  const at = COURSE.findIndex((each) => each.id === lesson.id)
  return { previous: COURSE[at - 1], next: COURSE[at + 1] }
}

/** The first lesson not finished, in course order. */
export const nextUnfinished = (done: Readonly<Record<string, Finished>>) => COURSE.find((lesson) => !done[lesson.id])

/** Each track with its written lessons; a track with none is left out. */
export const tracksWritten = () =>
  TRACKS.map((track) => ({ track, lessons: COURSE.filter((lesson) => lesson.track === track.id) })).filter((entry) => entry.lessons.length > 0)

/** The lessons whose title, or a name of what they teach, holds the words searched. */
export function search(query: string): LessonData[] {
  const words = query.trim().toLowerCase()
  if (words === '') return []
  return COURSE.filter((lesson) => lesson.title.toLowerCase().includes(words) || lesson.covers.some((name) => name.toLowerCase().includes(words)))
}

/** The action that opens a lesson, in the app's pages or the guide's. */
export const openLesson = (lesson: Pick<LessonData, 'id'>, place: Place = 'app'): Action => ({
  type: 'navigate',
  to: { page: PAGES[place].lesson, params: { lesson: lesson.id } },
})

/** The action that opens Home, the app's or the guide's. */
export const openHome = (place: Place = 'app'): Action => ({ type: 'navigate', to: { page: PAGES[place].home } })

/** The lessons with their live parts (src/lessons/index.ts): each must have one. */
export function withPractice(course: readonly LessonData[], practices: Readonly<Record<string, Practice>>): readonly Lesson[] {
  return course.map((lesson) => {
    const Practice = practices[lesson.id]
    if (!Practice) throw new Error(`${lesson.id} has no live part`)
    return { ...lesson, Practice }
  })
}
