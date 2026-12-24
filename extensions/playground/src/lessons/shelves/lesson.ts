import type { LessonMeta } from '../../kit/types'

export const lesson: LessonMeta = {
  id: 'shelves',
  track: 'collections',
  title: 'Shelves and cards',
  covers: ['Shelf', 'MediaCard', 'screen:grid'],
  runs: { web: true, desktop: true, phone: true, store: false },
  since: '0.1.12',
  explain: [
    'A `Shelf` is a row of cards that scrolls sideways under a title, 30 cards at most. A `MediaCard` has a title, a subtitle and a picture: the package\'s own, a cover, or an https address. Its press and its menu are its own.',
    'A whole page of cards is a grid screen, the Screen tab: sections of cards with a search field. A phone shows it in two columns.',
  ],
  do: [{ text: 'Press a card.' }, { text: "Hide a mix from its card's menu." }],
  code: [
    { tab: 'Component', file: 'example.tsx' },
    { tab: 'Screen', file: 'screen.ts' },
  ],
  docs: [
    { title: 'Shelves in the docs', path: '/docs/develop/components/collections#shelf' },
    { title: 'Pages of cards', path: '/docs/develop/interface#pages' },
  ],
  test: [{ press: 'Rainy train' }, { press: 'Hide Rainy train' }, { expect: 'done' }],
}
