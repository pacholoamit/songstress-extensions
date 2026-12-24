import type { LessonMeta } from '../../kit/types'

const hooks = (...names: string[]) => names.flatMap((name) => [`hooks.${name}`, `hook:${name}`])

export const lesson: LessonMeta = {
  id: 'users',
  track: 'data',
  title: 'Members',
  covers: ['users.get', 'users.list', ...hooks('onUserChange', 'onJamChange'), 'permission:users.read'],
  needs: ['users.read'],
  runs: { web: true, desktop: true, phone: true, store: true },
  since: '0.1.11',
  explain: [
    'With `users.read`, server code reads the server’s members: `users.list` all of them, `users.get` one by id, which answers null once they left. Each is an id and the name they show, nothing more.',
    '`onUserChange` tells a member joining, changing their name or leaving; `onJamChange`, a Jam starting, changing or ending, naming its members only with their own yes. The Server hooks lesson listens to both.',
  ],
  do: [
    { text: 'List the members of this server.' },
    { text: 'Ask for one of them by their id.', optional: true },
  ],
  code: [
    { tab: 'Server', file: 'server.ts' },
    { tab: 'songstress.json', file: 'piece.json' },
  ],
  docs: [
    { title: 'The library and members', path: '/docs/develop/api#the-library-and-members' },
    { title: 'Server hooks', path: '/docs/develop/hooks#server-hooks' },
  ],
  test: [
    { press: 'List the members' },
    { expect: 'text', text: '2 members' },
    { press: 'Reyna' },
    { expect: 'text', text: 'users.get answered: Reyna' },
    { expect: 'done' },
  ],
}
