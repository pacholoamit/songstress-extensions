import type { LessonMeta } from '../../kit/types'

export const lesson: LessonMeta = {
  id: 'stored',
  track: 'state',
  title: 'Kept and live',
  covers: ['createStoredStore', 'useHydrated', 'useStored', 'storage.patch'],
  needs: ['storage'],
  since: '0.1.16',
  runs: { web: true, desktop: true, phone: true, store: false },
  explain: [
    '`createStoredStore` keeps state under a key in your part of the store. Every surface that reads it agrees at once, on all your devices. `useStored` keeps one value, written whole.',
    'A change is sent as what changed: two writers of different fields both land; the same field goes to the later write; a field set to `null` is removed. An updater runs once. What shows is what JSON keeps: a `Date` becomes its text.',
    'Server code changes a field with `storage.patch`. `useHydrated` says when the first read answered.',
  ],
  do: [
    { text: 'Write a note and press Return.' },
    { text: 'Change it from the server, and watch your note stay.' },
    { text: 'Clear the server’s line.' },
  ],
  code: [
    { tab: 'Component', file: 'example.tsx' },
    { tab: 'Server', file: 'server.ts' },
    { tab: 'songstress.json', file: 'piece.json' },
  ],
  docs: [{ title: 'Kept and live', path: '/docs/develop/state#kept-and-live' }],
  test: [
    { wait: 'Kept: ', seconds: 10 },
    { type: 'Your note', text: 'Hello from the test' },
    { submit: 'Your note' },
    { expect: 'text', text: 'Kept: "Hello from the test". Edits: 1' },
    { press: 'Change it from the server' },
    { expect: 'text', text: 'Written by the server at' },
    { expect: 'text', text: 'Kept: "Hello from the test". Edits: 1' },
    { press: 'Clear the server’s line' },
    { expect: 'text', text: 'The server has not written here' },
    { expect: 'done' },
  ],
}
