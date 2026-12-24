// "The code": the lesson's own files, the part that runs it, behind one tap
// ("Show the code"). One file shows in an inset box; two or more in tabs, one
// a file (or one a part of a manifest piece too long for one). Under each,
// where the file is in the repository and a button that copies it.
//
// The files' text is the server entry's alone (src/lessons/sources.ts, read
// with ?raw), so the package holds one copy of it: the guide, drawn by the
// server, shows it in place (kit/shownCode.ts); the app's lesson
// page, drawn by client code, asks the server for the file shown once the
// person opens the code (kit/CodeOnAsk.tsx, the command code-read).

import { Box, Collapsible, Empty, HStack, IconButton, Section, Spacer, Stack, Tab, Tabs, Text, type UiElement } from 'songstress/ui'
import { tabId } from './region'
import { CODE_KEY } from './tree'
import type { CodePart, LessonData } from './types'
import { WORDS } from './words'

/** The server command that answers the text a code tab shows (kit/codeRead.ts). */
export const CODE_COMMAND = 'code-read'

/** Where the lessons' files are, in the official extensions repository. */
const FOLDER = 'extensions/playground/src/lessons'

/** What the app's client code holds of the section: whether it is open and the tab shown, told as the person
 * changes them, so it reads only the file shown. Left out (the guide's server page), the app keeps both. */
export interface CodeShown {
  readonly open: boolean
  readonly onOpen: (open: boolean) => void
  readonly tab: string
  readonly onTab: (tab: string) => void
}

export interface CodeSectionProps {
  readonly lesson: LessonData
  /** One file's part of the section: its text, or what stands for it while there is none. */
  readonly body: (part: CodePart) => UiElement
  readonly shown?: CodeShown
}

export function CodeSection({ lesson, body, shown }: CodeSectionProps) {
  const [only] = lesson.code
  // Closed in the app's own hands, it holds nothing: nothing of the code is drawn, or asked for, until it opens.
  const held = shown?.open === false ? null : lesson.code.length === 1 && only ? body(only) : (
    <Tabs key="code" value={shown?.tab} onSelect={shown?.onTab}>
      {lesson.code.map((part) => (
        <Tab id={tabId(part)} title={part.tab}>
          {body(part)}
        </Tab>
      ))}
    </Tabs>
  )
  return (
    <Section key={CODE_KEY} title={WORDS.theCode}>
      <Collapsible key="code-open" title={WORDS.showTheCode} open={shown?.open} onChange={shown?.onOpen}>
        {held}
      </Collapsible>
    </Section>
  )
}

/** Where a file is in the repository. */
export function PathLine({ lesson, part }: { lesson: Pick<LessonData, 'id'>; part: CodePart }) {
  return (
    <Text style="caption" tone="muted">
      {`${FOLDER}/${lesson.id}/${part.file}`}
    </Text>
  )
}

/** One file: its shown part, where it is, and Copy. */
export function CodeBlock({ lesson, part, text }: { lesson: LessonData; part: CodePart; text: string }) {
  return (
    <Stack gap="small">
      <Box variant="inset">
        <Text style="code">{text}</Text>
      </Box>
      <HStack gap="small" align="center">
        <PathLine lesson={lesson} part={part} />
        <Spacer />
        <IconButton key={`copy-${tabId(part)}`} icon="copy" label={WORDS.copyTheCode} onPress={{ type: 'copy', text }} />
      </HStack>
    </Stack>
  )
}

/** A file the server has no text for: say so, and where it is. */
export function NoCode({ lesson, part }: { lesson: LessonData; part: CodePart }) {
  return (
    <Stack gap="small">
      <Empty key="code-empty" icon="folder" title={WORDS.noCodeTitle} text={WORDS.noCodeText} />
      <PathLine lesson={lesson} part={part} />
    </Stack>
  )
}
