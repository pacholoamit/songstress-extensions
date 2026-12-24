// The guide's commands. Each acts for the member who ran it alone (its
// context's userId) and looks up only its own tables' entries (kit/guards.ts
// `isOwnKey`, kit/course.ts `courseLesson`): a name a page sent picks nothing
// else. An app of API 0.1.17 or later draws the guide's page again once a
// command run from it ends, unless the command opened another page or a sheet
// over it; an older app, as the command tells it (./drawn.ts).

import { songstress } from 'songstress/server'
import { courseLesson } from '../course'
import { drawGuideInOlderApps } from './drawn'
import { againFor, meetFor, resetFor } from './kept'
import { pressOf } from './parts'

/** The search of the guide's home: the guide again, showing what it finds. */
songstress.commands.register<{ value?: unknown } | undefined>('guide-find', (input) => {
  const find = typeof input?.value === 'string' ? input.value.trim() : ''
  const params: Record<string, string> = find === '' ? {} : { find }
  return { action: { type: 'navigate', to: { page: 'guide', params } } }
})

/** A press of a live part that the lesson's own code keeps no trace of (opening its page, copying a command): the row
 * it meets, for the member who pressed, then what the press does. The app draws the page again once this ends; a
 * press that opens a page or a sheet over it leaves it undrawn in every app, so this page is told to draw again
 * first. */
songstress.commands.register<{ lesson?: unknown; press?: unknown } | undefined>('guide-do', async (input, context) => {
  const { userId, answer, client } = context
  const found = pressOf(input)
  if (!found) return undefined
  await meetFor(userId, found.lesson, [found.press.row], client?.platform ?? 'web')
  const action = found.press.then?.(typeof answer === 'string' ? answer : undefined)
  if (action?.type === 'navigate') await songstress.ui.refresh({ page: 'guide-lesson' }, { userId })
  else await drawGuideInOlderApps(context)
  return action ? { action } : undefined
})

/** "Do it again" in the guide: the lesson's rows, its Done and what it made, forgotten for the member. */
songstress.commands.register<{ lesson?: unknown } | undefined>('guide-again', async (input, context) => {
  const lesson = courseLesson(input?.lesson)
  if (!lesson) return undefined
  await againFor(context.userId, lesson.id)
  await drawGuideInOlderApps(context)
  return undefined
})

/** "Reset my progress" in the guide, once the member said yes: their progress and what they made, forgotten. */
songstress.commands.register('guide-reset', async (_input, context) => {
  await resetFor(context.userId)
  await drawGuideInOlderApps(context, 'guide')
})
