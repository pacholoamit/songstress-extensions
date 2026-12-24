// Meeting rows of "Do this": one rule for the app's stored store
// (kit/progress.ts) and the guide's server code (kit/guide/kept.ts), which
// keep the same key, so a lesson is Done the same way wherever it was done.

import type { Platform } from 'songstress'
import type { LessonMeta } from './types'

/** A finished lesson: when, and in which app. */
export interface Finished {
  readonly at: string
  readonly on: Platform
}

/** What is kept, under the member's key "progress", with `$version: 1`. */
export interface ProgressData {
  /** Each finished lesson, by id. */
  readonly done: Readonly<Record<string, Finished>>
  /** The rows of "Do this" met in each lesson, by id. */
  readonly met: Readonly<Record<string, readonly number[]>>
}

/** Progress before the first lesson. */
export const START: ProgressData = { done: {}, met: {} }

/** The rows a lesson needs for Done. */
const needed = (lesson: Pick<LessonMeta, 'do'>) => lesson.do.flatMap((row, index) => (row.optional ? [] : [index]))

/** What meeting `rows` of a lesson makes of `was`: the progress after, or undefined when nothing changes; and
 * whether that finished the lesson. */
export function meeting(
  was: ProgressData,
  lesson: Pick<LessonMeta, 'id' | 'do'>,
  rows: readonly number[],
  on: Platform,
): { readonly now: ProgressData | undefined; readonly finishes: boolean } {
  const met = was.met[lesson.id] ?? []
  const added = rows.filter((row, at) => !met.includes(row) && rows.indexOf(row) === at)
  const all = added.length === 0 ? met : [...met, ...added].sort((a, b) => a - b)
  const finishes = !was.done[lesson.id] && needed(lesson).every((index) => all.includes(index))
  if (all === met && !finishes) return { now: undefined, finishes }
  return {
    finishes,
    now: {
      met: { ...was.met, [lesson.id]: all },
      done: finishes ? { ...was.done, [lesson.id]: { at: new Date().toISOString(), on } } : was.done,
    },
  }
}

/** Progress with one lesson forgotten: its rows and its Done ("Do it again"). */
export function forgetting(was: ProgressData, id: string): ProgressData {
  const { [id]: _met, ...met } = was.met
  const { [id]: _done, ...done } = was.done
  return { met, done }
}
