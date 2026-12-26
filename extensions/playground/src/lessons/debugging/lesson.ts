import type { LessonMeta } from '../../kit/types'

// The SDK records no name for the log or for `songstress dev`'s loop: this
// lesson covers nothing the coverage test names. It teaches console.log on
// each side, the one log both write to, what never to write there, and what
// `songstress dev` does with it (its options are the Build and release
// lesson's).
export const lesson: LessonMeta = {
  id: 'debugging',
  track: 'start',
  title: 'Logs',
  covers: [],
  runs: { web: true, desktop: true, phone: true, store: false },
  explain: [
    '`console.log` writes a line to the extension’s log, from the server and from every app. Client code’s lines are marked with their kind of app (`web`, `desktop`, `ios`, `android`), never with whose they are; on the web and the desktop the developer console has it too.',
    'An admin reads the log in Manage ▸ Extensions ▸ Playground ▸ Show its log. `songstress dev` prints it as it pushes each change you save.',
    'Never log what a member plays, types or keeps. An address loses its sign-in and query values.',
  ],
  do: [{ text: 'Write a line in this app.' }, { text: 'Write a line on the server.' }],
  code: [
    { tab: 'Component', file: 'example.tsx' },
    { tab: 'Server', file: 'server.ts' },
    { tab: 'Manifest', file: 'piece.json' },
  ],
  docs: [
    { title: 'Your extension’s log', path: '/docs/develop/api#your-extensions-log' },
    { title: 'Debug on your own server', path: '/docs/develop/testing#debug-on-your-own-server' },
    { title: 'The command line', path: '/docs/develop/cli' },
  ],
  test: [
    { press: 'Write a line here' },
    { expect: 'text', text: 'Written to Playground’s log from this app' },
    { press: 'Write a line on the server' },
    { expect: 'text', text: 'Written to Playground’s log on the server' },
    { expect: 'done' },
  ],
}
