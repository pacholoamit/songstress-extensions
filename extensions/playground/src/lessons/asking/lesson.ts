import type { LessonMeta } from '../../kit/types'

export const lesson: LessonMeta = {
  id: 'asking',
  track: 'surfaces',
  title: 'Asking',
  covers: ['action:confirm', 'action:pick', 'action:input', 'action:upload', 'testing:MockHost.dismiss'],
  runs: { web: true, desktop: true, phone: true, store: true },
  explain: [
    'A `pick`, an `input` and a `confirm` ask in Songstress’s own way, then carry on. A pick hands the id chosen to its command as `CommandContext.answer`, an input hands the text, and a confirm carries out its action on yes. An `upload` keeps a file of the device in the extension’s files.',
    'A command may answer with the next question, but two in a row is the most: a third is no action at all. `CommandContext.source` says which one asked.',
  ],
  do: [
    { text: 'Pick a friend, then write them a line.' },
    { text: 'Forget the line, saying yes when asked.' },
    { text: 'Add a picture from your device.', optional: true },
  ],
  code: [
    { tab: 'Component', file: 'example.tsx' },
    { tab: 'Server', file: 'server.ts' },
    { tab: 'Test', file: 'asking.test.tsx' },
    { tab: 'songstress.json', file: 'piece.json' },
  ],
  docs: [
    { title: 'Asking', path: '/docs/develop/interface#asking' },
    { title: 'Commands', path: '/docs/develop/commands' },
  ],
  test: [
    { press: 'Write to a friend' },
    { pick: 'Reyna' },
    { answer: 'See you at eight' },
    { expect: 'text', text: 'Reyna got "See you at eight", from an input' },
    { press: 'Forget it' },
    { confirm: true },
    { expect: 'done' },
  ],
}
