import type { LessonMeta } from '../../kit/types'

const KINDS = ['search', 'lookup', 'links', 'lyrics', 'metadata', 'artwork', 'artistInfo', 'scrobble', 'recommend', 'play', 'download']

export const lesson: LessonMeta = {
  id: 'providers',
  track: 'providers',
  title: 'Providers',
  covers: ['PROVIDER_KINDS', 'ProviderFailure', 'contributes:providers', 'permission:providers', ...KINDS.map((kind) => `provider:${kind}`)],
  runs: { web: true, desktop: true, phone: true, store: false },
  since: '0.1.14',
  explain: [
    'A provider answers beside Songstress’s own sources, never instead. The manifest declares each source under `contributes.providers`, by kind: the eleven of `PROVIDER_KINDS`. A source has an `id` and may have a `name`; one id under several kinds is one source. It needs `providers`, which the admin grants.',
    'A picture or words may carry a `credit`. Nothing found is an empty list or `null`; a source that cannot answer now throws a `ProviderFailure`.',
  ],
  do: [{ text: 'Look at three kinds.' }, { text: 'Pick a failure and read it.', optional: true }],
  code: [
    { tab: 'Component', file: 'example.tsx' },
    { tab: 'source.ts', file: 'source.ts' },
    { tab: 'songstress.json', file: 'piece.json' },
  ],
  docs: [
    { title: 'The kinds', path: '/docs/develop/providers#the-kinds' },
    { title: 'Every source', path: '/docs/develop/providers#every-source' },
    { title: 'Failure', path: '/docs/develop/providers#failure' },
  ],
  test: [
    { expect: 'text', text: 'For a member, as they search' },
    { choose: 'Kind', option: 'lyrics' },
    { expect: 'text', text: 'By the server for itself, in its nightly pass' },
    { choose: 'Kind', option: 'download' },
    { expect: 'done' },
  ],
}
