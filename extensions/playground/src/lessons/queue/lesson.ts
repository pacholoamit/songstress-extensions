import type { LessonMeta } from '../../kit/types'

export const lesson: LessonMeta = {
  id: 'queue',
  track: 'data',
  title: 'The queue',
  covers: ['queue.get', 'queue.add', 'queue.remove', 'queue.move', 'queue.clear', 'hooks.onQueueChange', 'hook:onQueueChange', 'action:queue'],
  needs: ['player.control', 'listening.read'],
  runs: { web: true, desktop: true, phone: true, store: false },
  since: '0.1.14',
  explain: [
    '`queue.get` and `onQueueChange` read what is to come. With the member’s own yes to `player.control`, `queue.add` puts songs next or last at any time; `move`, `remove` and `clear` change the order only right after a person pressed something of yours, and each names the song it means. The song playing plays on.',
    'A button’s `queue` action has the app add songs as its own Add to queue does. Here the lesson changes only the two songs it added.',
  ],
  do: [
    { text: 'Add two practice songs to play next.' },
    { text: 'Swap their places in the queue.' },
    { text: 'Take the practice songs out again.' },
  ],
  code: [
    { tab: 'Queue', file: 'example.tsx' },
    { tab: 'songstress.json', file: 'piece.json' },
  ],
  docs: [
    { title: 'The player, asked', path: '/docs/develop/data#the-player-asked' },
    { title: 'The player and the queue', path: '/docs/develop/api#the-player-and-the-queue' },
  ],
  test: [
    { expect: 'text', text: '1 song to come' },
    { press: 'Add two practice songs to play next' },
    { expect: 'text', text: 'Added 2 to play next' },
    { press: 'Swap the practice songs' },
    { expect: 'text', text: 'Swapped them' },
    { press: 'Take the practice songs out' },
    { expect: 'text', text: 'Took them out' },
    { expect: 'done' },
  ],
}
