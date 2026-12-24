import type { LessonMeta } from '../../kit/types'

export const lesson: LessonMeta = {
  id: 'stacks',
  track: 'components',
  title: 'Stacks',
  covers: ['Stack', 'HStack', 'Spacer', 'Divider', 'SPACES', 'ALIGNS', 'JUSTIFIES', 'WIDTHS'],
  runs: { web: true, desktop: true, phone: true, store: false },
  since: '0.1.12',
  explain: [
    '`Stack` stands its children top to bottom, `HStack` side by side. Room is a step of `SPACES`, never a size: each app turns `gap` and `padding` into its own spacing. `align` places children across a stack, `justify` along it.',
    'An `HStack` goes on to a new line when its children do not fit, as on a phone, unless `wrap` is false. A child with `grow` takes the room left. `Spacer` is room, `Divider` a line, and `width` is `fill` or `hug` on any component.',
  ],
  do: [{ text: 'Change the gap, the align and the justify.' }],
  code: [{ tab: 'Component', file: 'example.tsx' }],
  docs: [
    { title: 'Layout in the docs', path: '/docs/develop/components/layout#stack' },
    { title: 'Room and lines between parts', path: '/docs/develop/components/layout#spacer' },
  ],
  test: [
    { choose: 'Gap', option: 'large' },
    { choose: 'Align', option: 'center' },
    { choose: 'Justify', option: 'between' },
    { expect: 'text', text: 'All three of three changed' },
    { expect: 'done' },
  ],
}
