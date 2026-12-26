import type { LessonMeta } from '../../kit/types'

export const lesson: LessonMeta = {
  id: 'jobs',
  track: 'server',
  title: 'Jobs',
  covers: ['jobs.register', 'jobs.start', 'contributes:jobs', 'permission:jobs'],
  needs: ['jobs'],
  since: '0.1.11',
  runs: { web: true, desktop: true, phone: true, store: false },
  explain: [
    'A job is work on the server, shown in Activity while it runs. It runs `every` so often, `at` a time of day, or when your code calls `jobs.start`.',
    'One run has 28 seconds. Longer work goes in slices: do a part, keep your place in the store, and call `run.again()`. `run.progress()` tells Activity how far it is.',
    'Started with a member’s `userId`, the run is theirs in Activity. The same start again, while it waits or runs, is that run; another member’s, or another input, is its own.',
  ],
  do: [{ text: 'Start the practice job.' }, { text: 'Watch it finish here, or in Activity.' }],
  code: [
    { tab: 'Server', file: 'server.ts' },
    { tab: 'Component', file: 'example.tsx' },
    { tab: 'songstress.json', file: 'piece.json' },
  ],
  docs: [
    { title: 'Long work, in slices', path: '/docs/develop/jobs-and-routes#long-work-in-slices' },
    { title: 'Jobs', path: '/docs/develop/jobs-and-routes#jobs' },
  ],
  test: [{ press: 'Start the practice job' }, { wait: 'Slice 3 of 3', seconds: 60 }, { expect: 'done' }],
}
