import type { LessonMeta } from '../../kit/types'

export const lesson: LessonMeta = {
  id: 'tables',
  track: 'collections',
  title: 'Tables',
  covers: ['Table'],
  runs: { web: true, desktop: true, phone: true, store: false },
  since: '0.1.12',
  explain: [
    'A `Table` is rows of cells under one to eight columns, 200 rows at most. A cell is words, a badge, a progress, or a `time`, which each app writes in the person\'s own language and time zone. A string or a number is a words cell.',
    'On a phone, each row is drawn as a settings row: its first cell the label, its last the value. Fewer columns below show what a phone keeps.',
  ],
  do: [{ text: 'Press a row of the table.' }, { text: 'Empty the table.' }],
  code: [{ tab: 'Component', file: 'example.tsx' }],
  docs: [{ title: 'Tables in the docs', path: '/docs/develop/components/collections#table' }],
  test: [{ press: 'Reyna' }, { expect: 'text', text: 'Pressed: Reyna' }, { change: 'Empty', to: true }, { expect: 'done' }],
}
