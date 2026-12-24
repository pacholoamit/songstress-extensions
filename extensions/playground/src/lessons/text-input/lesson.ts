import type { LessonMeta } from '../../kit/types'

export const lesson: LessonMeta = {
  id: 'text-input',
  track: 'controls',
  title: 'Text fields',
  covers: ['TextInput', 'SearchField'],
  since: '0.1.12',
  runs: { web: true, desktop: true, phone: true, store: false },
  explain: [
    "`TextInput` tells `onChange` what it holds as the person types, and `onSubmit` when they press Return. With `multiline`, Return starts a new line, so give a button that keeps it. `maxLength` stops typing at its count, up to 2,000.",
    "There is no error state of its own: say what is wrong in a line under the field. `SearchField` is the app's own search, told as the person types.",
  ],
  do: [{ text: 'Name the playlist, then press Return.' }, { text: 'Search the songs and find one.' }],
  code: [{ tab: 'Component', file: 'example.tsx' }],
  docs: [
    { title: 'Text fields in the docs', path: '/docs/develop/components/controls#textinput' },
    { title: 'Search fields in the docs', path: '/docs/develop/components/controls#searchfield' },
  ],
  test: [
    { submit: 'Playlist name' },
    { expect: 'text', text: 'Give it a name of one letter or more.' },
    { type: 'Playlist name', text: 'Late drives' },
    { submit: 'Playlist name' },
    { expect: 'text', text: 'Kept as Late drives' },
    { type: 'Search songs', text: 'blue' },
    { expect: 'text', text: 'Blue in Green, All Blues' },
    { expect: 'done' },
  ],
}
