import type { LessonMeta } from '../../kit/types'

export const lesson: LessonMeta = {
  id: 'provider-search',
  track: 'providers',
  title: 'Catalogue sources',
  covers: ['registerCatalog', 'providers.search.register', 'providers.lookup.register', 'providers.links.register'],
  needs: ['providers'],
  runs: { web: true, desktop: true, phone: true, store: false },
  since: '0.1.10',
  explain: [
    'A catalogue source answers three kinds: `search` (the text, the types its manifest lists, a page of each), `lookup` (a track, album, artist or playlist by its own id) and `links` (an address its `patterns` claim). `registerCatalog` registers all three under one id, from one object.',
    'Its results join Songstress’s own, marked as the extension’s, where the admin orders them. Here the practice catalogue runs in place; turned on, it answers your own searches too.',
  ],
  do: [{ text: 'Search the practice catalogue.' }, { text: 'Open a result by its id.' }, { text: 'Read a practice link.', optional: true }],
  code: [
    { tab: 'server.ts', file: 'server.ts' },
    { tab: 'songstress.json', file: 'piece.json' },
  ],
  docs: [
    { title: 'A search source', path: '/docs/develop/providers#a-search-source' },
    { title: 'What your code answers', path: '/docs/develop/providers#what-your-code-answers' },
  ],
  test: [
    { type: 'Search the practice catalogue', text: 'scale' },
    { submit: 'Search the practice catalogue' },
    { expect: 'text', text: 'Found in place: 2' },
    { press: 'C Major Scale' },
    { expect: 'text', text: 'Opened by its id: C Major Scale' },
    { expect: 'done' },
  ],
}
