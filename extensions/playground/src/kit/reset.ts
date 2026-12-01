// Starting again: forgetting what the member did in Playground. Each lesson
// keeps what it makes under "lesson/<id>" (and the Storage lesson under
// "sandbox/"), so one prefix finds it all.

import { songstress } from 'songstress/client'
import { progress } from './progress'

/** Where a lesson keeps what the member made in it. */
export const scratchKey = (id: string) => `lesson/${id}`

/** Forgets one lesson: its rows, its Done and its own keys. */
export async function startAgain(id: string): Promise<void> {
  progress.getState().again(id)
  await forget([scratchKey(id), ...(await songstress.storage.keys(`${scratchKey(id)}/`))])
}

/** Forgets every lesson. */
export async function resetAll(): Promise<void> {
  progress.getState().reset()
  const keys = [...(await songstress.storage.keys('lesson/')), ...(await songstress.storage.keys('sandbox/'))]
  await forget(keys)
}

async function forget(keys: readonly string[]): Promise<void> {
  for (const key of keys) await songstress.storage.delete(key)
}
