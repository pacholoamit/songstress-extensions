import type { LessonMeta } from '../../kit/types'

export const lesson: LessonMeta = {
  id: 'storage',
  track: 'state',
  title: 'The store itself',
  covers: ['storage.get', 'storage.read', 'storage.set', 'storage.delete', 'storage.keys', 'storage.onChange', 'permission:storage'],
  needs: ['storage'],
  since: '0.1.16',
  runs: { web: true, desktop: true, phone: true, store: false },
  explain: [
    '`songstress.storage` is the store beneath the others: `get`, `read` (the value with its revision), `set`, `delete` and `keys`. Client code has the member’s part; server code names it with `{ userId }`, and with none keeps the extension’s own.',
    'The server gives each write a revision, greater for each later one. `set` with `ifRevision` is kept only while the key is still at it, else it answers `written: false`. A value holds 256 KiB at most. `storage.onChange` tells of each write to the member’s keys.',
  ],
  do: [
    { text: 'Keep a line, and read its revision.' },
    { text: 'Write again on the revision before.' },
    { text: 'Add one twice at once.' },
  ],
  code: [
    { tab: 'Component', file: 'example.tsx' },
    { tab: 'Count', file: 'count.tsx' },
    { tab: 'Server', file: 'server.ts' },
    { tab: 'songstress.json', file: 'piece.json' },
  ],
  docs: [
    { title: 'Kept and live', path: '/docs/develop/state#kept-and-live' },
    { title: 'Storage and secrets', path: '/docs/develop/api#storage-and-secrets' },
  ],
  test: [
    { type: 'A line to keep', text: 'First' },
    { submit: 'A line to keep' },
    { expect: 'text', text: 'Read "First" at revision' },
    { type: 'A line to keep', text: 'Second' },
    { submit: 'A line to keep' },
    { press: 'Write again on the revision before' },
    { expect: 'text', text: 'Refused: it is at revision' },
    { press: 'Add one twice at once' },
    { expect: 'text', text: 'Up by 2' },
    { expect: 'done' },
  ],
}
