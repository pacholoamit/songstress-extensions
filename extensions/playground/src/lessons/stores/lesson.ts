import type { LessonMeta } from '../../kit/types'

export const lesson: LessonMeta = {
  id: 'stores',
  track: 'state',
  title: 'Shared state',
  covers: ['createStore', 'useStore', 'shallow'],
  since: '0.1.16',
  runs: { web: true, desktop: true, phone: true, store: false },
  explain: [
    '`createStore` makes state that several components share, made once at the top of a module. It lives while the client entry runs: leave this lesson and come back, and the queue is as you left it.',
    '`useStore(store, selector)` reads the part a component needs, and draws it again only when that part changes. A selector that picks an object needs `shallow`, which compares it field by field.',
    'Actions sit beside the data. `setState` merges a change in; with `replace`, it puts a whole state in place.',
  ],
  do: [{ text: 'Add a song, and watch both parts.' }, { text: 'Skip to the next, and watch both.' }],
  code: [
    { tab: 'Component', file: 'example.tsx' },
    { tab: 'Store', file: 'store.ts' },
  ],
  docs: [{ title: 'State', path: '/docs/develop/state#state' }],
  test: [
    { press: 'Start over' },
    { press: 'Add a song' },
    { expect: 'text', text: 'Up next: Blue in Green, All Blues' },
    { press: 'Next' },
    { expect: 'text', text: 'Playing Blue in Green' },
    { expect: 'text', text: 'Up next: All Blues' },
    { expect: 'done' },
  ],
}
