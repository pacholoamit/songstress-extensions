import type { LessonMeta } from '../../kit/types'

export const lesson: LessonMeta = {
  id: 'network',
  track: 'server',
  title: 'The network',
  covers: [
    'net.fetch',
    'net.sha256',
    'net.hmacSha256',
    'fetchResponse',
    'fetchText',
    'fetchJson',
    'nullIfMissing',
    'findInAnswer',
    'HttpStatusError',
    'permission:network',
    'permission:network.local',
  ],
  needs: ['network'],
  since: '0.1.14',
  runs: { web: true, desktop: true, phone: true, store: false },
  explain: [
    '`net.fetch` is the only way out, to the `hosts` the `network` permission names, or to those the admin names where it leaves them out; `network.local` reaches your own network, from server code only. Each request carries `User-Agent: songstress-extension/<API version>` unless you name one.',
    'On the server, `fetchResponse` tries again once on a failure, `fetchText` and `fetchJson` throw an `HttpStatusError` for a status not 2xx, `nullIfMissing` turns a 404 into `null`, and `findInAnswer` reads an answer too large a block at a time. `sha256` and `hmacSha256` sign.',
  ],
  do: [{ text: 'Fetch the file from songstress.app.' }, { text: 'Sign a message of your own.' }],
  code: [
    { tab: 'Server', file: 'server.ts' },
    { tab: 'Component', file: 'example.tsx' },
    { tab: 'songstress.json', file: 'piece.json' },
  ],
  docs: [{ title: 'The network', path: '/docs/develop/api#the-network' }],
  test: [
    { press: 'Fetch the file' },
    { expect: 'text', text: 'songstress.app calls its app Songstress' },
    { type: 'A message to sign', text: 'Hello' },
    { press: 'Sign it' },
    { expect: 'text', text: 'HMAC-SHA256: ' },
    { expect: 'done' },
  ],
}
