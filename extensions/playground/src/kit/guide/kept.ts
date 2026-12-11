// The member's progress and what the lessons made, read and written by the
// guide's server code for the member it draws for or who pressed: the same
// key, "progress" with `$version: 1`, as the app's stored store (kit/met.ts
// is the one rule), and the same keys forgotten (kit/scratch.ts). Every call
// names the member; nothing here reaches another member's part.

import type { Platform } from 'songstress'
import { songstress } from 'songstress/server'
import { meeting, type ProgressData, START } from '../met'
import { forgetEvery, forgetLesson, type MemberStore, scratchKey } from '../scratch'
import type { LessonMeta } from '../types'

const KEY = 'progress'
const VERSION = 1

/** The member's part of the store, as kit/scratch.ts forgets in it. */
const partOf = (userId: string): MemberStore => ({
  keys: (prefix) => songstress.storage.keys(prefix, { userId }),
  delete: (key) => songstress.storage.delete(key, { userId }),
})

/** What a lesson keeps for the member under its own key (kit/scratch.ts), for its live part in the guide: undefined
 * while it keeps nothing, as the SDK says, though a Songstress server answers a key never set with null. */
export const readKept = async <Value>(id: string, userId: string): Promise<Value | undefined> =>
  (await songstress.storage.get<Value>(scratchKey(id), { userId })) ?? undefined

/** The member's progress, as kept. */
export async function readProgress(userId: string): Promise<ProgressData> {
  const kept = await songstress.storage.get<Partial<ProgressData>>(KEY, { userId })
  return { done: kept?.done ?? START.done, met: kept?.met ?? START.met }
}

/** Meets rows of a lesson for the member: the progress after. Only that lesson's entries are written (a merge
 * patch), so a row the member meets in an app meanwhile is kept too. */
export async function meetFor(userId: string, lesson: Pick<LessonMeta, 'id' | 'do'>, rows: readonly number[], on: Platform): Promise<ProgressData> {
  const was = await readProgress(userId)
  const { now } = meeting(was, lesson, rows, on)
  if (!now) return was
  const done = now.done[lesson.id]
  await songstress.storage.patch(KEY, { $version: VERSION, met: { [lesson.id]: [...(now.met[lesson.id] ?? [])] }, ...(done ? { done: { [lesson.id]: { ...done } } } : {}) }, { userId })
  return now
}

/** Forgets one lesson for the member: its rows, its Done and what it made. A merge patch's null removes. */
export async function againFor(userId: string, id: string): Promise<void> {
  await songstress.storage.patch(KEY, { $version: VERSION, met: { [id]: null }, done: { [id]: null } }, { userId })
  await forgetLesson(partOf(userId), id)
}

/** Forgets every lesson for the member. */
export async function resetFor(userId: string): Promise<void> {
  await songstress.storage.set(KEY, { $version: VERSION, ...START }, { userId })
  await forgetEvery(partOf(userId))
}
