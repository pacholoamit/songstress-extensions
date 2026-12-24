import type { LessonMeta } from '../../kit/types'

const hooks = (...names: string[]) => names.flatMap((name) => [`hooks.${name}`, `hook:${name}`])

export const lesson: LessonMeta = {
  id: 'player-read',
  track: 'data',
  title: 'Following the player',
  covers: [
    'player.getState',
    'usePlayer',
    ...hooks('onPlay', 'onPause', 'onTrackChange', 'onSeek', 'onVolumeChange', 'onProgress', 'onPlaybackState', 'onShuffleChange', 'onRepeatChange'),
    'permission:listening.read',
  ],
  needs: ['listening.read'],
  runs: { web: true, desktop: true, phone: true, store: false },
  since: '0.1.14',
  explain: [
    'Client code follows this device’s player with your yes to `listening.read`. `player.getState` answers once; the nine player hooks tell each change as it happens, however it happened; `usePlayer` keeps a component current with both.',
    'A hook observes and never blocks. The app holds each to a rate and tells a burst as its newest value. While you listen privately no hook fires and `getState` answers `not-available`. List each hook in the manifest’s `hooks.client`.',
  ],
  do: [
    { text: 'Pause or skip with the app’s own controls.' },
    { text: 'Move the volume, or the place in the song.', optional: true },
  ],
  code: [
    { tab: 'Component', file: 'example.tsx' },
    { tab: 'songstress.json', file: 'piece.json' },
  ],
  docs: [
    { title: 'Client hooks', path: '/docs/develop/hooks#client-hooks' },
    { title: 'The player and the queue', path: '/docs/develop/api#the-player-and-the-queue' },
  ],
  test: [{ expect: 'text', text: 'Nothing heard yet' }, { app: 'pause' }, { expect: 'text', text: 'onPause at ' }, { expect: 'done' }],
}
