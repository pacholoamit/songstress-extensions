import type { LessonMeta } from '../../kit/types'

export const lesson: LessonMeta = {
  id: 'helpers',
  track: 'server',
  title: 'Server helpers',
  covers: ['parseUrl', 'urlParam', 'resolveUrl', 'queryString', 'htmlToText', 'unescapeHtml', 'base64Bytes', 'base64Text', 'utf8Text', 'gunzip', 'foldText', 'matchScore', 'bestMatch', 'KeptValue'],
  runs: { web: true, desktop: true, phone: true, store: false },
  explain: [
    '`songstress/server` carries helpers that run in your extension with no permission of their own. They stand in for what the server’s sandbox lacks (`URL`, `atob`, `TextDecoder`, zlib) and for what every provider writes again.',
    '`matchScore` scores a song offered against the one wanted, 0 to 100; `bestMatch` keeps the best at 65 or more, names compared as `foldText` folds them. `parseUrl`, `urlParam`, `resolveUrl`, `queryString`, `htmlToText`, `unescapeHtml`, `base64Bytes`, `base64Text`, `utf8Text` and `gunzip` read text, addresses and bytes; `KeptValue` keeps a value a while.',
  ],
  do: [{ text: 'Score two titles that are the same song.' }, { text: 'Score two that are not.' }],
  code: [
    { tab: 'Server', file: 'server.ts' },
    { tab: 'Component', file: 'example.tsx' },
    { tab: 'songstress.json', file: 'piece.json' },
  ],
  docs: [{ title: 'Helpers', path: '/docs/develop/providers#helpers' }],
  test: [
    { press: 'Score them' },
    { expect: 'text', text: 'bestMatch keeps it' },
    { type: 'Offered', text: 'Freddie Freeloader' },
    { press: 'Score them' },
    { expect: 'text', text: 'under 65, bestMatch keeps none' },
    { expect: 'done' },
  ],
}
