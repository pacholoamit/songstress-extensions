/** @jsxImportSource songstress/ui/server */
// A lesson in the guide, drawn by the server: LessonLayout's order, as in the
// app, from what is kept when it is drawn. Every lesson's words, its code (the
// text the server entry holds) and Read more are here. A lesson with a live
// part in the guide (its guide.tsx) runs it, every handler an action, its rows
// met by what the lesson keeps; every other lesson says where it runs (the
// shape's 3.4). Refresh draws the page again with what changed, as pulling it
// down does on a phone.

import type { PermissionName } from 'songstress'
import { Button, HStack, ProseText, Stack } from 'songstress/ui'
import { CodeBlock, CodeSection, NoCode } from '../Code'
import { lacking, refusedGrants } from '../grants'
import { LessonLayout } from '../LessonLayout'
import type { ProgressData } from '../met'
import { Elsewhere, Missing } from '../Needs'
import { tabId } from '../region'
import { shownText } from '../shownCode'
import type { CodePart, GuidePart, LessonData } from '../types'
import { elsewhereWords, WORDS } from '../words'

export interface GuideLessonProps {
  readonly lesson: LessonData
  /** Its live part in the guide, when it has one, and what the lesson kept for the member. */
  readonly part: GuidePart | undefined
  readonly kept: unknown
  readonly progress: ProgressData
  /** The permissions the server's own registers were refused for. */
  readonly refused: readonly PermissionName[]
}

const NONE: readonly number[] = []

export function GuideLesson({ lesson, part, kept, progress, refused }: GuideLessonProps) {
  const met = progress.met[lesson.id] ?? NONE
  const away = lesson.elsewhere ? undefined : elsewhereWords(lesson.runs).row
  const missing = part ? lacking(lesson.needs, refusedGrants(refused)) : undefined
  return (
    <LessonLayout
      lesson={lesson}
      done={progress.done[lesson.id] !== undefined}
      place="guide"
      explain={<ProseText blocks={[...lesson.explain]} />}
      needs={missing ? <Missing name="needs" missing={missing} /> : null}
      tryIt={part ? <Live part={part} kept={kept} /> : <Elsewhere lesson={lesson} />}
      code={<CodeSection lesson={lesson} body={(code) => <Shown lesson={lesson} part={code} />} />}
      met={met}
      subtitleOf={(row) => (part?.rows.includes(row) ? undefined : away)}
      footer={part && met.length > 0 ? <Button key="again" title={WORDS.doItAgain} emphasis="quiet" onPress={{ type: 'invoke', command: 'guide-again', input: { lesson: lesson.id } }} /> : null}
    />
  )
}

/** One file's code, as the server entry holds it. */
function Shown({ lesson, part }: { lesson: LessonData; part: CodePart }) {
  const text = shownText(lesson.id, tabId(part))
  return text ? <CodeBlock lesson={lesson} part={part} text={text} /> : <NoCode lesson={lesson} part={part} />
}

/** The live part, and Refresh under it. */
function Live({ part, kept }: { part: GuidePart; kept: unknown }) {
  const { Try } = part
  return (
    <Stack gap="medium">
      <Try kept={kept} />
      <HStack>
        <Button key="refresh" title={WORDS.refresh} icon="refresh" emphasis="quiet" onPress={{ type: 'refresh' }} />
      </HStack>
    </Stack>
  )
}
