// The one lesson page, opened with params.lesson. One column at every width,
// top to bottom: where the lesson stands, its title (and Done), what it
// explains, what it needs, Try it, Do this, The code, Read more, the pager.
// The page's header is the declared title, "Playground"; the lesson's own
// title leads the body.

import type { Action, ClientInfo } from 'songstress/client'
import { Badge, Empty, HStack, List, ListItem, ProseText, Section, Stack, Text, useSetting, useState, useStore } from 'songstress/ui'
import { lessonOf, openHome, placeOf, runsHere } from './catalog'
import { Code } from './Code'
import { DoList } from './DoList'
import { Elsewhere, Needs } from './Needs'
import { Pager } from './Pager'
import { progress } from './progress'
import { startAgain } from './reset'
import type { Lesson } from './types'
import { DOCS, positionLine, sinceLine, WORDS } from './words'

export interface LessonPageProps {
  /** The lesson's id: the page's params.lesson. */
  readonly id: string | undefined
  readonly client: ClientInfo
  readonly userId: string
}

export function LessonPage({ id, client, userId }: LessonPageProps) {
  const lesson = lessonOf(id)
  if (!lesson) return <Empty title={WORDS.noLesson} text={WORDS.noLessonText} icon="search" buttonTitle={WORDS.openContents} onPress={openHome} />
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
  return (
    <Stack gap="large">
      <Heading lesson={lesson} done={done} />
      <Explain lesson={lesson} />
      <Needs needs={here ? lesson.needs : undefined} />
      <Section title={WORDS.tryIt}>
        {here ? <Practice key={`round-${round}`} lesson={lesson} met={met} meet={meet} note={note} client={client} userId={userId} /> : <Elsewhere lesson={lesson} />}
      </Section>
      <DoList lesson={lesson} met={met} notes={notes} here={here} onAgain={again} />
      <Code lesson={lesson} />
      <ReadMore lesson={lesson} />
      <Pager lesson={lesson} done={done} />
    </Stack>
  )
}

/** Where it stands ("Start here · 1 of 8"), its title, Done once done, and the API version it needs. */
function Heading({ lesson, done }: { lesson: Lesson; done: boolean }) {
  const { track, index, count } = placeOf(lesson)
  return (
    <Stack gap="xsmall">
      <Text style="caption" tone="muted">
        {positionLine(track.title, index, count)}
      </Text>
      <HStack gap="small" align="center" wrap>
        <Text style="title">{lesson.title}</Text>
        {done ? <Badge key="done" text={WORDS.done} tone="success" /> : null}
      </HStack>
      {lesson.since ? (
        <Text style="caption" tone="muted">
          {sinceLine(lesson.since)}
        </Text>
      ) : null}
    </Stack>
  )
}

/** What the lesson explains; the first paragraph only when the member asked for less on this device. */
function Explain({ lesson }: { lesson: Lesson }) {
  const less = useSetting<string>('explain') === 'short'
  return <ProseText blocks={less ? lesson.explain.slice(0, 1) : [...lesson.explain]} />
}

/** The docs pages the lesson follows, each opened on songstress.app. */
function ReadMore({ lesson }: { lesson: Lesson }) {
  return (
    <Section title={WORDS.readMore}>
      <List>
        {lesson.docs.map((link, index) => (
          <ListItem key={`docs-${index + 1}`} id={`docs-${index + 1}`} title={link.title} icon="external" onPress={{ type: 'openUrl', url: `${DOCS}${link.path}` }} />
        ))}
      </List>
    </Section>
  )
}
