import type { LessonMeta } from '../../kit/types'

export const lesson: LessonMeta = {
  id: 'toggles',
  track: 'controls',
  title: 'Switches and checkboxes',
  covers: ['Switch', 'Checkbox'],
  since: '0.1.12',
  runs: { web: true, desktop: true, phone: true, store: false },
  explain: [
    'A `Switch` turns something on or off at once, as a setting does. A `Checkbox` ticks one choice among several, or agrees to something before it happens.',
    'Each shows its `value` and tells your `onChange` the new one, `true` or `false`; you keep it, here with `useState`. A `help` line says more under the label, and `disabled` shows a choice that waits on another.',
  ],
  do: [{ text: 'Turn the switch on, then off.' }, { text: 'Tick the box, then clear it.' }],
  code: [{ tab: 'Component', file: 'example.tsx' }],
  docs: [
    { title: 'Switches in the docs', path: '/docs/develop/components/controls#switch' },
    { title: 'Checkboxes in the docs', path: '/docs/develop/components/controls#checkbox' },
  ],
  test: [
    { change: 'Send plays', to: true },
    { change: 'Only loved songs', to: true },
    { change: 'Only loved songs', to: false },
    { change: 'Send plays', to: false },
    { expect: 'text', text: 'Nothing is sent' },
    { expect: 'done' },
  ],
}
