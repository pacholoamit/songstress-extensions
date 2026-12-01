import type { Card, GridScreen, RenderContext } from 'songstress'
import { GLASS, MIXES } from './example'

const card = (mix: string): Card => ({
  type: 'card',
  id: mix,
  title: mix,
  image: GLASS,
  action: { type: 'toast', message: `Playing ${mix}` },
})

// The same mixes as a whole page: a grid screen of cards, in sections. As
// the person types in its search field, the page is rendered again with
// what they typed in context.search. A phone shows two columns.
export function mixesScreen(context: RenderContext): GridScreen {
  const typed = (context.search ?? '').trim().toLowerCase()
  const found = MIXES.filter((mix) => mix.toLowerCase().includes(typed))
  return {
    type: 'grid',
    sections: [
      { title: 'For you', items: found.slice(0, 4).map(card) },
      { title: 'More to try', items: found.slice(4).map(card) },
    ].filter((section) => section.items.length > 0),
    search: { placeholder: 'A mix' },
    empty: { title: 'No mix by that name', icon: 'radio' },
  }
}
