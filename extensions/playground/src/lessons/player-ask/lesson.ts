import type { LessonMeta } from '../../kit/types'

export const lesson: LessonMeta = {
  id: 'player-ask',
  track: 'data',
  title: 'Asking the player',
  covers: [
    'player.play',
    'player.pause',
    'player.next',
    'player.previous',
    'player.seek',
    'player.setVolume',
    'player.setShuffle',
    'player.setRepeat',
    'player.playSongs',
    'permission:player.control',
  ],
  needs: ['player.control', 'listening.read'],
  runs: { web: true, desktop: true, phone: true, store: false },
  since: '0.1.14',
  explain: [
    'Each member says yes to `player.control` for their own player. Ask `host.permissions()` where that stands before you offer a control; `{ extension: \'privacy\' }` leads to the yes.',
    'Client code then asks the player for what its own controls do. `playSongs` replaces the queue right after a person pressed something of yours, or a queue with no song; never a paused one.',
    'Put their settings back. Here practice songs play only when nothing is in the player, and the volume stays yours.',
  ],
  do: [
    { text: 'Change shuffle or repeat, then put them back.' },
    { text: 'With nothing playing, play the practice songs.', optional: true },
    { text: 'Pause or skip a practice song.', optional: true },
  ],
  code: [
    { tab: 'Player', file: 'example.tsx' },
    { tab: 'songstress.json', file: 'piece.json' },
  ],
  docs: [
    { title: 'Where a permission stands', path: '/docs/develop/permissions#where-a-permission-stands' },
    { title: 'The player, asked', path: '/docs/develop/data#the-player-asked' },
    { title: 'The player and the queue', path: '/docs/develop/api#the-player-and-the-queue' },
  ],
  test: [
    { change: 'Shuffle', to: true },
    { press: 'Put shuffle and repeat back' },
    { expect: 'text', text: 'Shuffle and repeat are as they were' },
    { expect: 'done' },
  ],
}
