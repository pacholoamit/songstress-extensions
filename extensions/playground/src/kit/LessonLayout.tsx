// A lesson's page as both pages draw it, the app's (LessonPage, client code)
// and the guide's (guide/GuideLesson, the server): one column at every width,
// top to bottom, where the lesson stands, its title (and Done), what it
// explains, what it needs, Try it, Do this, The code, Read more, the pager.
// The page's header is the declared title, "Playground"; the lesson's own
// title leads the body. Each page hands in the parts it draws its own way:
// the code too, which the guide's server page holds and the app's page asks
// the server for (kit/Code.tsx).

import { Badge, HStack, List, ListItem, Section, Stack, Text, type UiElement } from 'songstress/ui'
import { type Place, placeOf } from './course'
import { DoList, type DoListProps } from './DoList'
import { Pager } from './Pager'
import type { LessonData } from './types'
import { DOCS, positionLine, sinceLine, WORDS } from './words'

export interface LessonLayoutProps extends Omit<DoListProps, 'lesson'> {
  readonly lesson: LessonData
  readonly done: boolean
  readonly place: Place
  /** What it explains: every paragraph, or the first. */
  readonly explain: UiElement
  /** The callout of a permission missing, or nothing. */
  readonly needs: UiElement | null
  /** Its live part, or where it runs. */
  readonly tryIt: UiElement
  /** The code that runs it (kit/Code.tsx `CodeSection`). */
  readonly code: UiElement
}

export function LessonLayout({ lesson, done, place, explain, needs, tryIt, code, ...doList }: LessonLayoutProps) {
  return (
    <Stack gap="large">
      <Heading lesson={lesson} done={done} />
      {explain}
      {needs}
      <Section title={WORDS.tryIt}>{tryIt}</Section>
      <DoList lesson={lesson} {...doList} />
      {code}
      <ReadMore lesson={lesson} />
      <Pager lesson={lesson} done={done} place={place} />
    </Stack>
  )
}

/** Where it stands ("Start here · 1 of 8"), its title, Done once done, and the API version it needs. */
function Heading({ lesson, done }: { lesson: LessonData; done: boolean }) {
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

/** The docs pages the lesson follows, each opened on songstress.app. */
function ReadMore({ lesson }: { lesson: LessonData }) {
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
