// The live part: the shelf itself. A card's press meets its row, then opens
// Songstress's own page of the album or the artist, which asks the practice
// source's lookup for that id (source.ts, in Providers, answers it always).

import type { PracticeProps } from '../../kit/types'
import { TryIt } from '../../kit/TryIt'
import { type Card, Example, open, rowOf } from './example'

export function Practice({ meet }: PracticeProps) {
  const press = (card: Card) => () => {
    meet(rowOf(card))
    return open(card)
  }
  return (
    <TryIt>
      <Example press={press} />
    </TryIt>
  )
}
