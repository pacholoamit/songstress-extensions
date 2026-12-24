import type { LessonMeta } from '../../kit/types'

export const lesson: LessonMeta = {
  id: 'text',
  track: 'components',
  title: 'Text',
  covers: ['Text', 'ProseText', 'TONES'],
  runs: { web: true, desktop: true, phone: true, store: false },
  since: '0.1.12',
  explain: [
    '`Text` is words in one of six styles. `code` keeps every space and draws in a monospace face. Colour is a meaning, one of the seven `TONES`, never a colour of your own.',
    '`lines` cuts the words at 1 to 6 lines; left out, every word shows. `ProseText` draws paragraphs in the manifest\'s prose format: two levels of heading, bold, emphasis, code, https links and lists.',
  ],
  do: [{ text: 'Set the style to code.' }, { text: 'Try three tones.' }, { text: 'Cut the words to two lines.' }],
  code: [{ tab: 'Component', file: 'example.tsx' }],
  docs: [
    { title: 'Text in the docs', path: '/docs/develop/components/content#text' },
    { title: 'Prose in the docs', path: '/docs/develop/components/content#prosetext' },
  ],
  test: [
    { choose: 'Style', option: 'code' },
    { choose: 'Tone', option: 'accent' },
    { choose: 'Tone', option: 'muted' },
    { change: 'Lines', to: 2 },
    { expect: 'done' },
  ],
}
