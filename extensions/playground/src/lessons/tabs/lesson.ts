import type { LessonMeta } from '../../kit/types'

export const lesson: LessonMeta = {
  id: 'tabs',
  track: 'components',
  title: 'Tabs and collapsibles',
  covers: ['Tabs', 'Tab', 'Collapsible'],
  runs: { web: true, desktop: true, phone: true, store: false },
  since: '0.1.12',
  explain: [
    '`Tabs` shows one group of blocks at a time, each a `Tab` with an `id`, a `title` and an `icon`: two to six of them. A title is cut at 40 characters.',
    'With `onSelect`, the tab shown is your `value`, and you are told each choice. Without it the app keeps the choice. A `Collapsible` works the same way with `open` and `onChange`.',
  ],
  do: [{ text: 'Open each tab.' }, { text: 'Fold the collapsible.' }],
  code: [{ tab: 'Component', file: 'example.tsx' }],
  docs: [
    { title: 'Tabs in the docs', path: '/docs/develop/components/layout#tabs' },
    { title: 'Collapsibles in the docs', path: '/docs/develop/components/layout#collapsible' },
  ],
  test: [{ press: 'Albums' }, { press: 'Artists' }, { change: 'Credits', to: false }, { expect: 'done' }],
}
