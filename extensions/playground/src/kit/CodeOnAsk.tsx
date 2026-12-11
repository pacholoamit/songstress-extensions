// "The code" on the app's lesson page, drawn by client code, which holds none
// of the text: nothing is asked for until the person opens the code, and then
// only the file shown, from the server entry (the command code-read). A file
// read once is kept while the client code runs, so a tab shown again is not
// asked for twice. While it comes, the app's own placeholder; if the server
// does not answer, what happened and a way to ask again; if it has nothing
// for the file, where the file is.

import { songstress } from 'songstress/client'
import { Box, Callout, Skeleton, Stack, useAsync, useState } from 'songstress/ui'
import { CODE_COMMAND, CodeBlock, CodeSection, NoCode, PathLine } from './Code'
import { tabId } from './region'
import type { CodePart, LessonData } from './types'
import { WORDS } from './words'

/** The text read so far, by lesson and tab. */
const read = new Map<string, string>()

/** One tab's text: kept, or asked of the server entry; none when it has none. */
async function readCode(lesson: string, tab: string): Promise<string | undefined> {
  const key = `${lesson}/${tab}`
  const kept = read.get(key)
  if (kept !== undefined) return kept
  const text = await songstress.commands.execute<unknown>(CODE_COMMAND, { lesson, part: tab })
  if (typeof text !== 'string' || text === '') return undefined
  read.set(key, text)
  return text
}

export function CodeOnAsk({ lesson }: { lesson: LessonData }) {
  const [open, setOpen] = useState(false)
  const [tab, setTab] = useState(() => (lesson.code[0] ? tabId(lesson.code[0]) : ''))
  // Only the tab shown is asked for; the others wait, and are never seen.
  const body = (part: CodePart) => (lesson.code.length === 1 || tabId(part) === tab ? <Asked lesson={lesson} part={part} /> : <Waiting lesson={lesson} part={part} />)
  return <CodeSection lesson={lesson} body={body} shown={{ open, onOpen: setOpen, tab, onTab: setTab }} />
}

/** One file, asked for as it shows. */
function Asked({ lesson, part }: { lesson: LessonData; part: CodePart }) {
  const asked = useAsync(() => readCode(lesson.id, tabId(part)), [lesson.id, tabId(part)])
  if (asked.loading) return <Waiting lesson={lesson} part={part} />
  if (asked.error !== undefined) {
    return (
      <Stack gap="small">
        <Callout key="code-failed" tone="warning" title={WORDS.codeFailedTitle} text={WORDS.codeFailedText} buttonTitle={WORDS.tryAgain} onPress={() => asked.reload()} />
        <PathLine lesson={lesson} part={part} />
      </Stack>
    )
  }
  if (asked.data === undefined) return <NoCode lesson={lesson} part={part} />
  return <CodeBlock lesson={lesson} part={part} text={asked.data} />
}

/** The app's placeholder where the file's text comes, and where the file is. */
function Waiting({ lesson, part }: { lesson: LessonData; part: CodePart }) {
  return (
    <Stack gap="small">
      <Box variant="inset">
        <Skeleton shape="text" count={4} />
      </Box>
      <PathLine lesson={lesson} part={part} />
    </Stack>
  )
}
