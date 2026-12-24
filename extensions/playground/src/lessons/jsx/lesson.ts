import type { LessonMeta } from '../../kit/types'

export const lesson: LessonMeta = {
  id: 'jsx',
  track: 'components',
  title: 'Components and JSX',
  covers: ['jsx', 'jsxs', 'jsxDEV', 'Fragment', 'JSX'],
  runs: { web: true, desktop: true, phone: true, store: false },
  since: '0.1.12',
  explain: [
    'A component is a function: its props in, a tree out. Your `tsconfig.json` sets `jsxImportSource` to `songstress/ui`, so each tag you write compiles to a call of `jsx` or `jsxs` (`jsxDEV` in a development build).',
    'The tree is data, and Songstress draws it in each app. A node you write by hand, a plain object, stands beside elements. `<>` is a `Fragment`: children with nothing around them.',
    'The field under the example is the greeting\'s `name` prop.',
  ],
  do: [{ text: 'Type a name for the greeting.' }],
  code: [{ tab: 'Component', file: 'example.tsx' }],
  docs: [
    { title: 'Components in the docs', path: '/docs/develop/components' },
    { title: 'Setting up JSX', path: '/docs/develop/components#set-up' },
  ],
  test: [{ type: 'Name', text: 'Reyna' }, { expect: 'text', text: 'Hello, Reyna' }, { expect: 'done' }],
}
