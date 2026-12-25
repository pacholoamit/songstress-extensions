import type { LessonMeta } from '../../kit/types'

export const lesson: LessonMeta = {
  id: 'required',
  track: 'settings',
  title: 'Required settings',
  covers: [],
  since: '0.1.18',
  runs: { web: true, desktop: true, phone: true, store: false },
  explain: [
    'Mark a setting `required` when nothing of yours works without it. While it is empty, Songstress runs none of your code for whoever lacks it, and shows them the way to it. A default fills it, and so does 0; a value your update no longer takes does not.',
    'What fills it in still runs: the buttons of `menus["settings/actions"]` and your sign-in. Once it is saved, the rest starts by itself.',
    'Playground works without any setting, so it requires none: the test runs a small extension that does.',
  ],
  do: [{ text: 'Fill the account in, and see what runs.' }, { text: 'Copy the command that runs its test.' }],
  code: [
    { tab: 'songstress.json', file: 'sync.json' },
    { tab: 'Server', file: 'sync.ts' },
    { tab: 'Test', file: 'sync.test.ts' },
  ],
  docs: [{ title: 'A setting you can’t do without', path: '/docs/develop/commands#a-setting-you-cant-do-without' }],
  test: [
    { expect: 'text', text: 'Not run, and the person is told why' },
    { type: 'Account', text: 'ana' },
    { expect: 'text', text: 'What waited runs' },
    { press: 'Copy the test’s command' },
    { expect: 'done' },
  ],
}
