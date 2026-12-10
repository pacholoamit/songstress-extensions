// The guide's commands. Each acts for the member who ran it alone (its
// context's userId) and looks up only its own tables' entries (kit/guards.ts
// `isOwnKey`, kit/course.ts `courseLesson`): a name a page sent picks nothing
// else.

import type { Action } from 'songstress'
import { songstress } from 'songstress/server'
import { courseLesson } from '../course'
import { againFor, meetFor, resetFor } from './kept'
import { pressOf } from './parts'

const REFRESH: Action = { type: 'refresh' }

/** The search of the guide's home: the guide again, showing what it finds. */
songstress.commands.register<{ value?: unknown } | undefined>('guide-find', (input) => {
  const find = typeof input?.value === 'string' ? input.value.trim() : ''
  const params: Record<string, string> = find === '' ? {} : { find }
  return { action: { type: 'navigate', to: { page: 'guide', params } } }
})

/** A press of a live part that the lesson's own code keeps no trace of (opening its page, copying a command): the row
 * it meets, for the member who pressed, then what the press does. The page is drawn again for them. */
songstress.commands.register<{ lesson?: unknown; press?: unknown } | undefined>('guide-do', async (input, { userId, answer, client }) => {
  const found = pressOf(input)
  if (!found) return undefined
  await meetFor(userId, found.lesson, [found.press.row], client?.platform ?? 'web')
  await songstress.ui.refresh({ page: 'guide-lesson' }, { userId })
  return { action: found.press.then(typeof answer === 'string' ? answer : undefined) }
})

/** "Do it again" in the guide: the lesson's rows, its Done and what it made, forgotten for the member. */
songstress.commands.register<{ lesson?: unknown } | undefined>('guide-again', async (input, { userId }) => {
  const lesson = courseLesson(input?.lesson)
  if (!lesson) return undefined
  await againFor(userId, lesson.id)
  return { action: REFRESH }
})

/** "Reset my progress" in the guide, once the member said yes: their progress and what they made, forgotten. */
songstress.commands.register('guide-reset', async (_input, { userId }) => {
  await resetFor(userId)
  return { action: REFRESH }
})
