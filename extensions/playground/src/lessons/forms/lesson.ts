import type { LessonMeta } from '../../kit/types'

export const lesson: LessonMeta = {
  id: 'forms',
  track: 'controls',
  title: 'Form screens',
  covers: ['screen:form'],
  runs: { web: true, desktop: true, phone: true, store: true },
  explain: [
    'A form is a whole screen: sections of fields and one button that sends them. It suits a few values sent together, and works wherever server pages do.',
    'Six kinds of field: `text-field`, `switch`, `checkbox`, `slider`, `picker`, `date-picker`. The app keeps what is typed until the person sends it; your command then gets each value by its field `name`, in `context.values`, with `source` set to `"form"`.',
  ],
  do: [{ text: 'Open the practice form.' }, { text: 'Name the playlist and send the form.' }],
  code: [
    { tab: 'Server', file: 'server.ts' },
    { tab: 'Component', file: 'example.tsx' },
    { tab: 'Manifest', file: 'piece.json' },
  ],
  docs: [{ title: 'Screens and fields', path: '/docs/develop/interface#pages' }],
  test: [
    { press: 'Open the practice form' },
    { type: 'Name', text: 'Late drives' },
    { change: 'Shuffle', to: false },
    { press: 'Send' },
    { expect: 'text', text: 'name: "Late drives"' },
    { expect: 'done' },
  ],
}
