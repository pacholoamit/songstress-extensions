import type { LessonMeta } from '../../kit/types'

const hooks = (...names: string[]) => names.flatMap((name) => [`hooks.${name}`, `hook:${name}`])

export const lesson: LessonMeta = {
  id: 'server-hooks',
  track: 'server',
  title: 'Server hooks',
  covers: hooks('onPlay', 'onScrobble', 'onFavorite', 'onRating', 'onPlaylistChange', 'onLibraryChange', 'onScanComplete', 'onAcquired', 'onAcquireFailed', 'onUserChange', 'onJamChange'),
  needs: ['listening.read', 'library.read', 'users.read'],
  runs: { web: true, desktop: true, phone: true, store: true },
  explain: [
    'A server hook tells your server code what happened, for every member who said yes, from every app, phones too. List it under `hooks.server`. Nothing waits for it: no hook can stall the music.',
    'Plays (`onPlay`) are live only. Marks, ratings and counted plays are told at least once, in order, a week back at most: take an event you already kept as done. A listener that throws has heard it. Library and playlist changes come gathered, and say `overflow` when some were lost.',
  ],
  do: [
    { text: 'Heart a song, or give one stars.' },
    { text: 'Start a song on any device of yours.', optional: true },
  ],
  code: [
    { tab: 'Server', file: 'server.ts' },
    { tab: 'Component', file: 'example.tsx' },
    { tab: 'songstress.json', file: 'piece.json' },
  ],
  docs: [{ title: 'Server hooks', path: '/docs/develop/hooks#server-hooks' }],
  test: [{ expect: 'text', text: 'Nothing heard yet' }, { app: 'heart song' }, { expect: 'text', text: 'Marked ' }, { expect: 'done' }],
}
