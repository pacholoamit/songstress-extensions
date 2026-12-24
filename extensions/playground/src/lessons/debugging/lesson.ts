import type { LessonMeta } from '../../kit/types'

// The SDK records no name for the log or for `songstress dev`'s loop: this
// lesson covers nothing the coverage test names. It teaches console.log on
// each side, where each side's lines are read, and what `songstress dev` does
// with them (its options are the Build and release lesson's).
export const lesson: LessonMeta = {
  id: 'debugging',
  track: 'start',
  title: 'Logs',
  covers: [],
  runs: { web: true, desktop: true, phone: true, store: false },
  explain: [
    '`console.log` writes a line where the code runs. Client code’s lines go to the browser’s console in the web and desktop apps, led by the extension’s id; the phone apps keep them to themselves.',
    'Server code’s lines go to the extension’s log, which an admin reads in Manage ▸ Extensions ▸ Playground ▸ Show its log. There, an address loses its sign-in and the values of its query. `songstress dev` prints the same log as it pushes each change you save.',
    'Write a line on each side.',
  ],
  do: [{ text: 'Write a line in this app.' }, { text: 'Write a line on the server.' }],
  code: [
    { tab: 'Component', file: 'example.tsx' },
    { tab: 'Server', file: 'server.ts' },
    { tab: 'Manifest', file: 'piece.json' },
  ],
  docs: [
    { title: 'Debug on your own server', path: '/docs/develop/testing#debug-on-your-own-server' },
    { title: 'The command line', path: '/docs/develop/cli' },
  ],
  test: [{ press: 'Write a line here' }, { press: 'Write a line on the server' }, { expect: 'text', text: 'Written to Playground’s log' }, { expect: 'done' }],
}
