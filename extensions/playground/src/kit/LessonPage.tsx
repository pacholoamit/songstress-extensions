// The lesson page of the app's pages, opened with params.lesson: drawn by
// client code, its live part running here, checked as the lesson's own code
// sees each row done. Its order is LessonLayout's, which the guide shares.

import type { Action, ClientInfo } from 'songstress/client'
import { Button, Empty, ProseText, useSetting, useState, useStore } from 'songstress/ui'
import { lessonOf, runsHere } from './catalog'
import { CodeOnAsk } from './CodeOnAsk'
import { openHome } from './course'
import { LessonLayout } from './LessonLayout'
import { Elsewhere, Needs } from './Needs'
import { progress } from './progress'
import { startAgain } from './reset'
import type { Lesson } from './types'
import { elsewhereWords, WORDS } from './words'

export interface LessonPageProps {
  /** The lesson's id: the page's params.lesson. */
  readonly id: string | undefined
  readonly client: ClientInfo
  readonly userId: string
}

export function LessonPage({ id, client, userId }: LessonPageProps) {
  const lesson = lessonOf(id)
  if (!lesson) return <Empty title={WORDS.noLesson} text={WORDS.noLessonText} icon="search" buttonTitle={WORDS.openContents} onPress={openHome()} />
  // Keyed by the lesson, so another lesson opened in its place starts afresh.
  return <LessonBody key={lesson.id} lesson={lesson} client={client} userId={userId} />
}

const NONE: readonly number[] = []

function LessonBody({ lesson, client, userId }: { lesson: Lesson; client: ClientInfo; userId: string }) {
  const done = useStore(progress, (state) => state.done[lesson.id] !== undefined)
  const met = useStore(progress, (state) => state.met[lesson.id] ?? NONE)
  const [notes, setNotes] = useState<Readonly<Record<number, string>>>({})
  const [round, setRound] = useState(0)
  const here = runsHere(lesson, client)

  const meet = (row: number): Action | undefined =>
    progress.getState().meet(lesson, row, client.platform) ? { type: 'toast', message: WORDS.lessonDone, tone: 'success' } : undefined
  const note = (row: number, text: string) => setNotes((was) => (was[row] === text ? was : { ...was, [row]: text }))
  const again = async () => {
    setNotes({})
    setRound((was) => was + 1)
    await startAgain(lesson.id)
  }

  const { Practice } = lesson
  const away = lesson.elsewhere ? undefined : elsewhereWords(lesson.runs).row
  return (
    <LessonLayout
      lesson={lesson}
      done={done}
      place="app"
      explain={<Explain lesson={lesson} />}
      needs={<Needs needs={here ? lesson.needs : undefined} />}
      tryIt={here ? <Practice key={`round-${round}`} lesson={lesson} met={met} meet={meet} note={note} client={client} userId={userId} /> : <Elsewhere lesson={lesson} />}
      code={<CodeOnAsk lesson={lesson} />}
      met={met}
      subtitleOf={(row) => (here ? notes[row] : away)}
      footer={here && met.length > 0 ? <Button key="again" title={WORDS.doItAgain} emphasis="quiet" onPress={again} /> : null}
    />
  )
}

/** What the lesson explains; the first paragraph only when the member asked for less on this device. */
function Explain({ lesson }: { lesson: Lesson }) {
  const less = useSetting<string>('explain') === 'short'
  return <ProseText blocks={less ? lesson.explain.slice(0, 1) : [...lesson.explain]} />
}
