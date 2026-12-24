import type { LessonMeta } from '../../kit/types'

export const lesson: LessonMeta = {
  id: 'buttons',
  track: 'controls',
  title: 'Buttons',
  covers: ['Button', 'IconButton', 'confirmed', 'EMPHASES'],
  since: '0.1.12',
  runs: { web: true, desktop: true, phone: true, store: false },
  explain: [
    "A button runs something when it is pressed. You say what it does and how much it stands out; Songstress draws it in the app's own look on every platform.",
    "`emphasis` is how much it stands out: `primary` for the one thing a page is for, `secondary` for the rest, `quiet` among others, `danger` for what cannot be undone. `busy` shows work under way; `disabled`, that it can't be pressed now.",
    '`IconButton` shows an icon alone, its `label` read aloud. `confirmed()` asks first, and runs your handler only on yes.',
  ],
  do: [{ text: 'Press it with three different emphases.' }, { text: 'Start again, and say yes when asked.' }],
  code: [{ tab: 'Component', file: 'example.tsx' }],
  docs: [
    { title: 'Buttons in the docs', path: '/docs/develop/components/controls#button' },
    { title: 'Asking first', path: '/docs/develop/interface#asking' },
  ],
  test: [
    { choose: 'Emphasis', option: 'Secondary' },
    { press: 'Press me' },
    { choose: 'Emphasis', option: 'Danger' },
    { press: 'Press me' },
    { choose: 'Emphasis', option: 'Quiet' },
    { press: 'Press me' },
    { press: 'Start again' },
    { confirm: true },
    { expect: 'done' },
  ],
}
