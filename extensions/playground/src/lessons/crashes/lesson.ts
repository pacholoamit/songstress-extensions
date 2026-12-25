import type { LessonMeta } from '../../kit/types'

export const lesson: LessonMeta = {
  id: 'crashes',
  track: 'server',
  title: 'When it stops',
  covers: [],
  since: '0.1.18',
  runs: { web: true, desktop: true, phone: true, store: false },
  explain: [
    'A crash is server code that uses up its memory, calls itself without end, or still runs when its time is up; never a throw, nor a call still waiting for an answer.',
    'The third in five minutes stops your extension for everyone, until an admin presses "Start it again" in Manage or it is updated. An app holds back client code it stopped three times in ten minutes.',
    'Playground never crashes to show you. Work in slices and keep your place: code started again has lost its variables.',
  ],
  do: [{ text: 'Add up all 900 songs.' }, { text: 'Copy the command that runs its test.' }],
  code: [
    { tab: 'Server', file: 'server.ts' },
    { tab: 'Test', file: 'slices.test.ts' },
    { tab: 'Component', file: 'example.tsx' },
    { tab: 'songstress.json', file: 'piece.json' },
  ],
  docs: [
    { title: 'When your extension is stopped', path: '/docs/develop/api#when-your-extension-is-stopped' },
    { title: 'Limits', path: '/docs/develop/api#limits' },
  ],
  test: [
    { expect: 'text', text: 'Nothing added up yet' },
    { press: 'Add up 300 songs' },
    { expect: 'text', text: '300 of 900 songs added up' },
    { press: 'Add up 300 songs' },
    { expect: 'text', text: '600 of 900 songs added up' },
    { press: 'Add up 300 songs' },
    { expect: 'text', text: 'They play for 60 hours' },
    { press: 'Copy the test’s command' },
    { expect: 'done' },
  ],
}
