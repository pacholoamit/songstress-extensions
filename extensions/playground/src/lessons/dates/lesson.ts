import type { LessonMeta } from '../../kit/types'

export const lesson: LessonMeta = {
  id: 'dates',
  track: 'controls',
  title: 'Dates',
  covers: ['DatePicker'],
  since: '0.1.12',
  runs: { web: true, desktop: true, phone: true, store: false },
  explain: [
    'A `DatePicker` picks a day, and a day is text: `YYYY-MM-DD`, with no time of day and no time zone, so it means the same day on every device. `onChange` is told the day chosen.',
    '`minimum` and `maximum` hold it to the days you take; a day outside them cannot be picked. A day that is no real day of the calendar is left out.',
  ],
  do: [{ text: 'Pick a night of the tour.' }, { text: 'Pick its first night.' }],
  code: [{ tab: 'Component', file: 'example.tsx' }],
  docs: [{ title: 'Date pickers in the docs', path: '/docs/develop/components/controls#datepicker' }],
  test: [
    { change: 'Concert night', to: '2027-03-14' },
    { expect: 'text', text: '2027-03-14, night 14 of the tour' },
    { change: 'Concert night', to: '2027-03-01' },
    { expect: 'done' },
  ],
}
