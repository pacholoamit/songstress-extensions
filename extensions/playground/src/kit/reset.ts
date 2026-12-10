// Starting again in the app's pages: forgetting what the member did in
// Playground, their progress and what the lessons made (kit/scratch.ts).

import { songstress } from 'songstress/client'
import { progress } from './progress'
import { forgetEvery, forgetLesson } from './scratch'

export { scratchKey } from './scratch'

/** Forgets one lesson: its rows, its Done and its own keys. */
export async function startAgain(id: string): Promise<void> {
  progress.getState().again(id)
  await forgetLesson(songstress.storage, id)
}

/** Forgets every lesson. */
export async function resetAll(): Promise<void> {
  progress.getState().reset()
  await forgetEvery(songstress.storage)
}
