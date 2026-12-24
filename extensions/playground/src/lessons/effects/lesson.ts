import type { LessonMeta } from '../../kit/types'

export const lesson: LessonMeta = {
  id: 'effects',
  track: 'state',
  title: 'Effects',
  covers: ['useEffect', 'useMemo', 'useCallback', 'MOUNT_LIMIT', 'MOUNT_INTERVAL'],
  since: '0.1.12',
  runs: { web: true, desktop: true, phone: true, store: false },
  explain: [
    '`useEffect` starts work after the component is drawn: a timer, a listener. The function it answers is its cleanup, run before it starts again when a dependency changes, and when the component goes.',
    '`useMemo` keeps a value worked out until what it depends on changes; `useCallback` keeps one function across draws.',
    'A tree reaches the app at most every 33 ms (`MOUNT_INTERVAL`), and an app holds 16 mounts of one extension (`MOUNT_LIMIT`).',
  ],
  do: [{ text: 'Start the metronome.' }, { text: 'Stop it, and watch its cleanup run.' }],
  code: [{ tab: 'Component', file: 'example.tsx' }],
  docs: [{ title: 'State', path: '/docs/develop/state#state' }],
  test: [
    { change: 'Tick', to: true },
    { wait: '2 ticks', seconds: 3 },
    { change: 'Tick', to: false },
    { expect: 'text', text: 'Cleaned up once' },
    { expect: 'done' },
  ],
}
