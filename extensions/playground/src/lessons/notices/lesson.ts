import type { LessonMeta } from '../../kit/types'

export const lesson: LessonMeta = {
  id: 'notices',
  track: 'surfaces',
  title: 'Notices',
  covers: ['ui.notify', 'action:openUrl', 'action:copy', 'action:share', 'action:toast', 'action:notify'],
  runs: { web: true, desktop: true, phone: true, store: true },
  since: '0.1.4',
  explain: [
    'A `toast` is a few words that go by themselves. A notice, the `notify` action, stays until it is closed: a title, a message, a `tone`, and up to two buttons, each with its own action. The app shows it with the extension’s name.',
    'A notice is an action, so a press or a command’s answer shows one. Code tells one with `ui.notify`, ten an hour at most, while an app is open: nothing is kept for one that is closed. `copy`, `share` and `openUrl` are actions too.',
  ],
  do: [{ text: 'Send a notice and press "Answer it".' }, { text: 'Tell one from code.' }],
  code: [
    { tab: 'Component', file: 'example.tsx' },
    { tab: 'Server', file: 'server.ts' },
    { tab: 'songstress.json', file: 'piece.json' },
  ],
  docs: [
    { title: 'Notices', path: '/docs/develop/interface#notices' },
    { title: 'Actions', path: '/docs/develop/interface#actions' },
  ],
  test: [
    { choose: 'Tone', option: 'Success' },
    { press: 'Send a notice' },
    { press: 'Answer it' },
    { expect: 'text', text: 'Answered a success notice, by an action' },
    { press: 'Tell me from code' },
    { expect: 'done' },
  ],
}
