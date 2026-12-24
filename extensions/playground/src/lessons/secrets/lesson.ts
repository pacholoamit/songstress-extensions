import type { LessonMeta } from '../../kit/types'

export const lesson: LessonMeta = {
  id: 'secrets',
  track: 'settings',
  title: 'Secrets',
  covers: ['secrets.get', 'secrets.set', 'secrets.delete', 'permission:secrets', 'setting:secret'],
  needs: ['secrets'],
  since: '0.1.1',
  runs: { web: true, desktop: true, phone: true, store: false },
  explain: [
    '`secrets` keeps credentials sealed on the server, with `get`, `set` and `delete`: the server’s own, or a member’s with `{ userId }`. They never reach an app, not even your client code.',
    'A setting of type `secret` is what a person types: a password field on your settings page, never shown again and read by server code alone. Tell an app what it needs to know, never the secret itself.',
  ],
  do: [
    { text: 'Keep a practice token, sealed on the server.' },
    { text: 'Set "Practice secret" (Settings ▸ Extensions ▸ Playground), then ask.' },
    { text: 'Forget the token.' },
  ],
  code: [
    { tab: 'Server', file: 'server.ts' },
    { tab: 'Component', file: 'example.tsx' },
    { tab: 'songstress.json', file: 'piece.json' },
  ],
  docs: [{ title: 'Storage and secrets', path: '/docs/develop/api#storage-and-secrets' }],
  test: [
    { press: 'Keep a token' },
    { expect: 'text', text: 'is kept, sealed' },
    { app: 'set secret' },
    { press: 'Ask the server' },
    { expect: 'text', text: 'Practice secret: 12 characters' },
    { press: 'Forget the token' },
    { expect: 'text', text: 'No token kept' },
    { expect: 'done' },
  ],
}
