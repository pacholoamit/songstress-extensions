/** @jsxImportSource songstress/ui/server */
// The guide's two pages, drawn by the server for the member looking, from
// what is kept when each is drawn: `guide` (Home) and `guide-lesson` (a
// lesson, params.lesson). The sidebar opens the guide where client code does
// not run (`when: "!clientCode"`); the app's own pages run everywhere else.

import { songstress } from 'songstress/server'
import { Empty } from 'songstress/ui'
import { courseLesson, openHome } from '../course'
import { WORDS } from '../words'
import { GuideHome } from './GuideHome'
import { GuideLesson } from './GuideLesson'
import { meetFor, readProgress } from './kept'
import { partOf } from './parts'

songstress.ui.pages.register('guide', async ({ userId, params }) => {
  const [progress, welcome] = await Promise.all([readProgress(userId), songstress.settings.get<string>('welcome', { userId })])
  return <GuideHome progress={progress} welcome={welcome} find={params.find ?? ''} />
})

songstress.ui.pages.register('guide-lesson', async ({ userId, client, params }) => {
  const lesson = courseLesson(params.lesson)
  if (!lesson) return <Empty title={WORDS.noLesson} text={WORDS.noLessonText} icon="search" buttonTitle={WORDS.openContents} onPress={openHome('guide')} />
  const part = partOf(lesson.id)
  const kept = part ? await part.read(userId) : undefined
  // The rows what the lesson kept now meets, kept with the member's progress as they are drawn.
  const progress = part ? await meetFor(userId, lesson, part.met(kept), client.platform) : await readProgress(userId)
  // Where what its live part needs stands for the member, read each time it is drawn.
  const grants = part && lesson.needs?.length ? await songstress.host.permissions({ userId }) : undefined
  return <GuideLesson lesson={lesson} part={part} kept={kept} progress={progress} grants={grants} />
})
