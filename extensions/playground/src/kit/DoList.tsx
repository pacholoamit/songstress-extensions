// "Do this": one to three rows, each checked once it is met. A row's subtitle
// says what is left, or where it runs when it cannot run here. Below them,
// what the page offers for the rows: "Do it again", which forgets the
// lesson's rows and its Done and starts its live part afresh.

import { Glyph, List, ListItem, Section, Stack, type UiElement } from 'songstress/ui'
import type { LessonMeta } from './types'
import { WORDS } from './words'

export interface DoListProps {
  readonly lesson: Pick<LessonMeta, 'do'>
  readonly met: readonly number[]
  /** What a row says under it, by its index. */
  subtitleOf(row: number): string | undefined
  /** Below the rows. */
  readonly footer?: UiElement | null
}

export function DoList({ lesson, met, subtitleOf, footer }: DoListProps) {
  return (
    <Section title={WORDS.doThis}>
      <Stack gap="small">
        <List>
          {lesson.do.map((row, index) => (
            <ListItem
              key={`do-${index + 1}`}
              id={`do-${index + 1}`}
              title={row.text}
              subtitle={subtitleOf(index)}
              leading={<Glyph name="check" tone={met.includes(index) ? 'success' : 'muted'} />}
            />
          ))}
        </List>
        {footer ?? null}
      </Stack>
    </Section>
  )
}
