import type { LessonMeta } from '../../kit/types'

export const lesson: LessonMeta = {
  id: 'slider',
  track: 'controls',
  title: 'Sliders',
  covers: ['Slider'],
  since: '0.1.12',
  runs: { web: true, desktop: true, phone: true, store: false },
  explain: [
    'A `Slider` picks a number between `minimum` and `maximum`, and tells your `onChange` where it stands as the person slides. `step` is how far one move goes; left out, the app picks one. A few steps show a tick each.',
    'The phones hold its numbers as 32-bit floats: give bounds a float carries, and round what you show, as 0.1 may arrive as 0.10000000149.',
  ],
  do: [{ text: 'Set it to 0.5 on the 0 to 1 range.' }, { text: 'Slide it to each end.' }],
  code: [{ tab: 'Component', file: 'example.tsx' }],
  docs: [{ title: 'Sliders in the docs', path: '/docs/develop/components/controls#slider' }],
  test: [
    { change: 'Level', to: 0.5 },
    { expect: 'text', text: '50% of the way' },
    { change: 'Level', to: 1 },
    { choose: 'Range', option: 'Minus 12 to 12' },
    { change: 'Level', to: -12 },
    { expect: 'done' },
  ],
}
