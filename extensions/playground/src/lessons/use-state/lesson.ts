import type { LessonMeta } from '../../kit/types'

export const lesson: LessonMeta = {
  id: 'use-state',
  track: 'state',
  title: "A component's state",
  covers: ['useState', 'useReducer', 'useRef'],
  since: '0.1.12',
  runs: { web: true, desktop: true, phone: true, store: false },
  explain: [
    "A component keeps state while it is mounted: while the person has its page open. `useState` holds one value and redraws when you set it. `useReducer` holds one that changes in named ways, each worked out by a function of the state before.",
    '`useRef` keeps a value between draws without drawing again. All three start over when the component goes: leaving the page, or a phone stopping client code in the background.',
  ],
  do: [{ text: 'Count to three.' }, { text: 'Undo one.' }],
  code: [{ tab: 'Component', file: 'example.tsx' }],
  docs: [{ title: 'State', path: '/docs/develop/state#state' }],
  test: [
    { press: 'Add one' },
    { press: 'Add one' },
    { press: 'Add one' },
    { press: 'Undo' },
    { change: 'Show the history', to: true },
    { expect: 'text', text: '0, 1' },
    { expect: 'done' },
  ],
}
