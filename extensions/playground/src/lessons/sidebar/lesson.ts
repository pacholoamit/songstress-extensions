import type { LessonMeta } from '../../kit/types'

export const lesson: LessonMeta = {
  id: 'sidebar',
  track: 'surfaces',
  title: 'Sidebar and badges',
  covers: ['ui.sidebar.setBadge', 'contributes:sidebar'],
  runs: { web: true, desktop: true, phone: true, store: false },
  since: '0.1.13',
  explain: [
    'An extension adds up to five entries to the sidebar’s Extensions section, on a phone the Library tab’s Extensions group. Each opens a `page` or a `view`, or runs a `command`. `order` places them, lower first, and `when` shows one only while its condition holds.',
    '`ui.sidebar.setBadge` puts a count from 1 to 9999 on an entry, a `"dot"`, or nothing (`null` or 0). Client code sets it in its own app; the server entry for one member or every member, kept.',
  ],
  do: [
    { text: 'Give Playground a badge of 3.' },
    { text: 'Make it a dot.' },
    { text: 'Take the badge away.' },
  ],
  code: [{ tab: 'Component', file: 'example.tsx' }],
  docs: [
    { title: 'The sidebar', path: '/docs/develop/sidebar' },
    { title: 'Status and context', path: '/docs/develop/status-and-context' },
  ],
  test: [
    { press: 'Badge of 3' },
    { expect: 'text', text: 'The badge shows 3' },
    { press: 'A dot' },
    { press: 'No badge' },
    { expect: 'text', text: 'The badge is gone' },
    { expect: 'done' },
  ],
}
