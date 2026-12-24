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
    'A job is work on the server that shows in Activity while it runs. It runs by itself `every` so often or `at` a time of day, or when your code starts it with `jobs.start`.',
    'One run has 28 seconds. Longer work goes in slices: do a part, keep your place in the store, and call `run.again()`. `run.progress()` tells Activity how far it is.',
    'Started with a member’s `userId`, the run is theirs in Activity. A start while the job runs is answered with that run.',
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
