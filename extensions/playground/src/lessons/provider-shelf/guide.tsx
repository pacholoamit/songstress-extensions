/** @jsxImportSource songstress/ui/server */
// The lesson in the guide: the same shelf. The guide's own command meets a
// card's row, then answers with the card's action, so Songstress opens its page.

import { guideDo } from '../../kit/guide/press'
import type { GuidePart, GuidePress } from '../../kit/types'
import { CARDS, Example, open, rowOf } from './example'
import { lesson } from './lesson'

/** What guide-do does for each card, by the card's id. */
const presses: Readonly<Record<string, GuidePress>> = Object.fromEntries(
  CARDS.map((card) => [card.id, { row: rowOf(card), then: () => open(card) }]),
)

export const guide: GuidePart<undefined> = {
  rows: [0, 1],
  read: () => Promise.resolve(undefined),
  met: () => [],
  Try: () => <Example press={(card) => guideDo(lesson.id, card.id)} />,
  presses,
  walk: [{ visit: 'Scales and Arpeggios', steps: [] }, { visit: 'Metronome Club', steps: [] }, { expect: 'done' }],
}
