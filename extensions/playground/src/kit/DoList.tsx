// "Do this": one to three rows, each checked when the lesson's own code sees
// it done. A row's subtitle says what is left. "Do it again" forgets the
// lesson's rows and its Done, and starts its live part afresh.

import { Button, Glyph, List, ListItem, Section, Stack } from 'songstress/ui'
import type { Lesson } from './types'
import { elsewhereWords, WORDS } from './words'

export interface DoListProps {
  readonly lesson: Lesson
  readonly met: readonly number[]
  readonly notes: Readonly<Record<number, string>>
  /** Whether the live part runs in this app. */
  readonly here: boolean
  readonly onAgain: () => void
}

export function DoList({ lesson, met, notes, here, onAgain }: DoListProps) {
  const away = lesson.elsewhere ? undefined : elsewhereWords(lesson.runs).row
  return (
    <Section title={WORDS.doThis}>
      <Stack gap="small">
        <List>
          {lesson.do.map((row, index) => (
            <ListItem
              key={`do-${index + 1}`}
              id={`do-${index + 1}`}
              title={row.text}
              subtitle={here ? notes[index] : away}
              leading={<Glyph name="check" tone={met.includes(index) ? 'success' : 'muted'} />}
            />
          ))}
        </List>
        {here && met.length > 0 ? <Button key="again" title={WORDS.doItAgain} emphasis="quiet" onPress={onAgain} /> : null}
      </Stack>
    </Section>
  )
}
