import type { LessonMeta } from '../../kit/types'

export const lesson: LessonMeta = {
  id: 'feedback',
  track: 'components',
  title: 'Progress and states',
  covers: ['Progress', 'Callout', 'Empty', 'Skeleton'],
  runs: { web: true, desktop: true, phone: true, store: false },
  since: '0.1.12',
  explain: [
    'Every block that waits for something has three states besides ready. While it loads, a `Skeleton` in the shape of what is coming. With nothing to show, `Empty` says so and what will show there.',
    '`Progress` says how far, from 0 to 1, as a bar or a ring; with no value, that work is going on and its end is not known. A `Callout` is a notice in one of four tones, with one button when there is something to do.',
  ],
  do: [{ text: 'Drag the progress to the end.' }, { text: 'Turn loading on, then off.' }, { text: "Press the callout's button." }],
  code: [{ tab: 'Component', file: 'example.tsx' }],
  docs: [
    { title: 'Progress in the docs', path: '/docs/develop/components/content#progress' },
    { title: 'Callouts in the docs', path: '/docs/develop/components/content#callout' },
    { title: 'Empty and loading states', path: '/docs/develop/components/content#empty' },
  ],
  test: [
    { change: 'How far', to: 1 },
    { change: 'Loading', to: true },
    { change: 'Loading', to: false },
    { press: 'Try them again' },
    { expect: 'done' },
  ],
}
