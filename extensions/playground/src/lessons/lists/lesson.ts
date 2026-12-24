import type { LessonMeta } from '../../kit/types'

export const lesson: LessonMeta = {
  id: 'lists',
  track: 'collections',
  title: 'Lists',
  covers: ['List', 'ListItem', 'screen:list'],
  runs: { web: true, desktop: true, phone: true, store: false },
  since: '0.1.12',
  explain: [
    'A `List` holds rows, 200 at most. A `ListItem` has a title, a subtitle, what stands at its start (`leading`) and its end (`trailing`), and may be `disabled`. Its `key` keeps its own state, a switch here, when the rows move.',
    'With no rows, a list says so: `emptyTitle`. A whole page of rows is a list screen, the Screen tab: the app draws its search field and renders again for what is typed, and for more rows at the end.',
  ],
  do: [{ text: 'Press a row.' }, { text: 'Search the list.' }, { text: 'Show more rows at its end.' }],
  code: [
    { tab: 'Component', file: 'example.tsx' },
    { tab: 'Screen', file: 'screen.ts' },
  ],
  docs: [
    { title: 'Lists in the docs', path: '/docs/develop/components/collections#list' },
    { title: 'Pages of rows', path: '/docs/develop/interface#pages' },
  ],
  test: [{ press: 'Night radio' }, { press: 'Show more' }, { type: 'Search the stations', text: 'snow' }, { expect: 'done' }],
}
