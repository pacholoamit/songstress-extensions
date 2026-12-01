// The member's progress through the course: a stored store, so it is kept in
// their part of Playground's store under the key "progress" and is live on
// every surface and every device of theirs at once. Server code reads the same
// key (the Routes lesson's GET /progress); it carries `$version: 1`.

import type { Platform } from 'songstress/client'
import { createStoredStore } from 'songstress/ui'
import type { LessonMeta } from './types'

/** A finished lesson: when, and in which app. */
export interface Finished {
  readonly at: string
  readonly on: Platform
}

/** What is kept. */
export interface ProgressData {
  /** Each finished lesson, by id. */
  readonly done: Readonly<Record<string, Finished>>
  /** The rows of "Do this" met in each lesson, by id. */
  readonly met: Readonly<Record<string, readonly number[]>>
}

const START: ProgressData = { done: {}, met: {} }

/** The rows a lesson needs for Done. */
const needed = (lesson: Pick<LessonMeta, 'do'>) => lesson.do.flatMap((row, index) => (row.optional ? [] : [index]))

export const progress = createStoredStore(
  'progress',
  START,
  (set, get) => ({
    /** Marks a row met; answers true when that finished the lesson. */
    meet(lesson: Pick<LessonMeta, 'id' | 'do'>, row: number, on: Platform): boolean {
      const was = get()
      const met = was.met[lesson.id] ?? []
      const now = met.includes(row) ? met : [...met, row].sort((a, b) => a - b)
      const finishes = !was.done[lesson.id] && needed(lesson).every((index) => now.includes(index))
      if (now === met && !finishes) return false
      set({
        met: { ...was.met, [lesson.id]: now },
        done: finishes ? { ...was.done, [lesson.id]: { at: new Date().toISOString(), on } } : was.done,
      })
      return finishes
    },
    /** Forgets one lesson: its rows and its Done ("Do it again"). */
    again(id: string): void {
      const { [id]: _met, ...met } = get().met
      const { [id]: _done, ...done } = get().done
      set({ met, done })
    },
    /** Forgets every lesson. */
    reset(): void {
      set(START)
    },
  }),
  { version: 1 },
)
