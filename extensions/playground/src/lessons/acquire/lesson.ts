import type { LessonMeta } from '../../kit/types'

export const lesson: LessonMeta = {
  id: 'acquire',
  track: 'data',
  title: 'Asking for songs',
  covers: ['library.acquire', 'permission:library.acquire'],
  runs: { web: true, desktop: true, phone: true, store: false },
  since: '0.1.14',
  explain: [
    '`library.acquire` asks for songs to be brought into the library in a member’s name, as their own Add to Library does: Songstress’s own sources find each one, it counts toward their daily limit, and Activity shows it as theirs. `onAcquired` or `onAcquireFailed` tells how it went.',
    'It needs `library.acquire` and each member’s own yes. It brings music onto your server, so here it is code to read and copy, never run.',
  ],
  do: [{ text: 'Write a song you want, then copy the call.' }],
  code: [
    { tab: 'Server', file: 'find.ts' },
    { tab: 'Component', file: 'example.tsx' },
  ],
  docs: [
    { title: 'Songs asked for', path: '/docs/develop/data#songs-asked-for' },
    { title: 'Permissions', path: '/docs/develop/permissions' },
  ],
  test: [
    { type: 'Title', text: 'Naima' },
    { type: 'Artist', text: 'John Coltrane' },
    { press: 'Copy the call' },
    { expect: 'done' },
  ],
}
