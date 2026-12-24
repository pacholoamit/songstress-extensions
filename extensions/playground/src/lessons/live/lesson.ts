import type { LessonMeta } from '../../kit/types'

export const lesson: LessonMeta = {
  id: 'live',
  track: 'surfaces',
  title: 'Live',
  covers: ['ui.refresh', 'ui.post', 'hooks.onMessage', 'hook:onMessage', 'action:refresh'],
  runs: { web: true, desktop: true, phone: true, store: false },
  since: '0.1.11',
  explain: [
    'What an extension draws is rendered when it shows, and again on a `refresh` action, a pull to refresh, or `ui.refresh` from code: client code’s at once, the server entry’s for one member at most once in five seconds. The server entry’s is drawn again, too, once a command run from it ends.',
    '`ui.post` hands the member’s open apps a message from the server entry, which client code hears with `hooks.onMessage`. Nothing is kept or replayed: a message is a signal. What a surface shows belongs in the store.',
  ],
  do: [
    { text: 'Ask the server to post a message.' },
    { text: 'Open the live page, then draw it again.' },
  ],
  code: [
    { tab: 'Component', file: 'example.tsx' },
    { tab: 'Server', file: 'server.ts' },
    { tab: 'songstress.json', file: 'piece.json' },
  ],
  docs: [
    { title: 'Live', path: '/docs/develop/interface#live' },
    { title: 'State', path: '/docs/develop/state' },
  ],
  test: [
    { press: 'Ask the server to post' },
    { expect: 'text', text: 'Heard: {"posts":1}' },
    { press: 'Open the live page' },
    { press: 'Draw it again' },
    { expect: 'text', text: 'The live page has rendered 2 times' },
    { expect: 'done' },
  ],
}
