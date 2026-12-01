import type { LessonMeta } from '../../kit/types'

export const lesson: LessonMeta = {
  id: 'boxes',
  track: 'components',
  title: 'Grids and boxes',
  covers: ['Grid', 'Box', 'Section'],
  runs: { web: true, mac: true, phone: true, store: false },
  since: '0.1.12',
  explain: [
    '`Grid` lays blocks in columns: 2 to 6, or `auto`, as many as the width takes. A number is the most: at a phone\'s width a grid shows two.',
    '`Box` is a surface around blocks: `plain`, the app\'s `card`, or a quiet `inset`. A card never holds a card: inside one, it is drawn plain. That is why this example stands outside the card the other lessons use.',
    '`Section` groups blocks under a title, with a `footer` line of help.',
  ],
  do: [{ text: 'Try each of the three variants.' }, { text: 'Try two numbers of columns.' }],
  code: [{ tab: 'Component', file: 'example.tsx' }],
  docs: [
    { title: 'Grids in the docs', path: '/docs/develop/components/layout#grid' },
    { title: 'Boxes and sections', path: '/docs/develop/components/layout#box' },
  ],
  test: [
    { choose: 'Variant', option: 'card' },
    { choose: 'Variant', option: 'plain' },
    { choose: 'Columns', option: '2' },
    { choose: 'Columns', option: '3' },
    { expect: 'text', text: 'Two column counts tried' },
    { expect: 'done' },
  ],
}
