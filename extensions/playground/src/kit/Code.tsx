// "The code": the lesson's own files, the part that runs it. One file shows in
// an inset box; two or more in tabs, one a file (or one a part of a manifest
// piece too long for one). Under each, where the file is in the repository
// and a button that copies it.

import { Box, HStack, IconButton, Section, Skeleton, Spacer, Stack, Tab, Tabs, Text } from 'songstress/ui'
import { shownOf, tabId } from './region'
import { CODE_KEY } from './tree'
import type { CodePart, LessonData } from './types'
import { WORDS } from './words'

/** Where the lessons' files are, in the official extensions repository. */
const FOLDER = 'extensions/playground/src/lessons'

export function Code({ lesson }: { lesson: LessonData }) {
  const [only] = lesson.code
  return (
    <Section key={CODE_KEY} title={WORDS.theCode}>
      {lesson.code.length === 1 && only ? (
        <CodeBlock lesson={lesson} part={only} />
      ) : (
        <Tabs key="code">
          {lesson.code.map((part) => (
            <Tab id={tabId(part)} title={part.tab}>
              <CodeBlock lesson={lesson} part={part} />
            </Tab>
          ))}
        </Tabs>
      )}
    </Section>
  )
}

/** One file: its shown part, where it is, and Copy. */
export function CodeBlock({ lesson, part }: { lesson: LessonData; part: CodePart }) {
  const source = lesson.sources[part.file]
  const shown = typeof source === 'string' ? shownOf(part, source) : undefined
  return (
    <Stack gap="small">
      <Box variant="inset">{shown === undefined ? <Skeleton shape="text" count={4} /> : <Text style="code">{shown}</Text>}</Box>
      <HStack gap="small" align="center">
        <Text style="caption" tone="muted">{`${FOLDER}/${lesson.id}/${part.file}`}</Text>
        <Spacer />
        {shown === undefined ? null : <IconButton key={`copy-${tabId(part)}`} icon="copy" label={WORDS.copyTheCode} onPress={{ type: 'copy', text: shown }} />}
      </HStack>
    </Stack>
  )
}
