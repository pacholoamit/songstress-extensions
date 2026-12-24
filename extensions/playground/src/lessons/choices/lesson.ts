import type { LessonMeta } from '../../kit/types'

export const lesson: LessonMeta = {
  id: 'choices',
  track: 'controls',
  title: 'Choosing',
  covers: ['Select', 'Segmented', 'Menu', 'MenuOption'],
  since: '0.1.12',
  runs: { web: true, desktop: true, phone: true, store: false },
  explain: [
    '`Segmented` shows two to five choices side by side: right for a few that change the view at once. `Select` folds up to 100 into a menu, with a `placeholder` while nothing is chosen. Both tell `onChange` the `value` chosen.',
    '`Menu` is a button that opens actions, not values: each `MenuOption` runs its own `onSelect`, and `destructive` marks one that removes something.',
  ],
  do: [{ text: 'Choose a period.' }, { text: 'Choose an order.' }, { text: 'Choose something from "More".' }],
  code: [{ tab: 'Component', file: 'example.tsx' }],
  docs: [
    { title: 'Selects in the docs', path: '/docs/develop/components/controls#select' },
    { title: 'Segmented controls in the docs', path: '/docs/develop/components/controls#segmented' },
    { title: 'Menus in the docs', path: '/docs/develop/components/controls#menu' },
  ],
  test: [
    { choose: 'Period', option: 'Week' },
    { choose: 'Order', option: 'Title' },
    { expect: 'text', text: 'Your top songs of the week, by title' },
    { choose: 'More', option: 'Pin to the top' },
    { expect: 'done' },
  ],
}
