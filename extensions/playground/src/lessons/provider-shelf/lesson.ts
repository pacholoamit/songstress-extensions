import type { LessonMeta } from '../../kit/types'

export const lesson: LessonMeta = {
  id: 'provider-shelf',
  track: 'providers',
  title: 'Catalogue shelf',
  covers: ['to:catalog'],
  needs: ['providers'],
  runs: { web: true, desktop: true, phone: true, store: true },
  since: '0.1.18',
  explain: [
    'Show what a service has on a shelf, and let Songstress do the rest. A press that navigates to `{ catalog, source, id }` opens its own page, the one Search opens: the songs, Add to Library, an artist to follow.',
    '`source` is a `lookup` of your own whose `types` hold the kind (`album`, `artist` or `playlist`), and `id` what it is handed. A tap that names any other source is left out, and a test fails on it.',
    'The practice songs are made up: look, then come back.',
  ],
  do: [{ text: 'Open an album from the shelf.' }, { text: 'Open an artist from the shelf.' }],
  code: [
    { tab: 'Component', file: 'example.tsx' },
    { tab: 'Test', file: 'shelf.test.tsx' },
  ],
  docs: [
    { title: 'A shelf of what a service has', path: '/docs/develop/providers#a-shelf-of-what-a-service-has' },
    { title: 'Actions', path: '/docs/develop/interface#actions' },
  ],
  test: [{ press: 'Scales and Arpeggios' }, { press: 'Metronome Club' }, { expect: 'done' }],
}
