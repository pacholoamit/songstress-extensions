// #region example
import type { Action } from 'songstress'
import { type Handler, MediaCard, Shelf } from 'songstress/ui'
import { ALBUMS, ARTISTS } from '../providers/catalogue'

// What the shelf shows: here the practice source's albums and artists, in
// yours what the service says is new.
export const CARDS = [
  ...ALBUMS.map(({ id, title, artists }) => (
    { kind: 'album' as const, id, title, by: artists.join(', ') })),
  ...ARTISTS.map(({ id, name }) => (
    { kind: 'artist' as const, id, title: name, by: 'Artist' })),
]
export type Card = typeof CARDS[number]

// Songstress's own page of it. `source` is an id of the manifest's
// contributes.providers.lookup, and `id` what that lookup is handed.
export const open = ({ kind, id }: Card): Action =>
  ({ type: 'navigate', to: { catalog: kind, source: 'playground', id } })

export function Example({ press = open }: {
  // How Playground counts a press before the page opens.
  press?: (card: Card) => Handler
}) {
  return (
    <Shelf title="New in the practice catalogue">
      {CARDS.map((card) => (
        <MediaCard key={card.id} id={card.id} title={card.title}
          subtitle={card.by} onPress={press(card)} />
      ))}
    </Shelf>
  )
}
// #endregion

/** The row of "Do this" a card meets: an album's the first, an artist's the second. */
export const rowOf = ({ kind }: Card) => (kind === 'album' ? 0 : 1)
