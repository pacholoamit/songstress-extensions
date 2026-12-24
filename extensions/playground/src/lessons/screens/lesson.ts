import type { LessonMeta } from '../../kit/types'

export const lesson: LessonMeta = {
  id: 'screens',
  track: 'surfaces',
  title: 'Screens',
  covers: ['screen:list', 'screen:grid', 'screen:tree', 'screen:detail', 'screen:form'],
  runs: { web: true, desktop: true, phone: true, store: true },
  explain: [
    'A page’s renderer answers a whole screen, by its `type`: a `list` of rows, a `grid` of cards, a `tree` of nodes, a `detail` of blocks, or a `form`, which has a lesson of its own. Each app draws it its own way.',
    'A list, a grid or a tree may ask for a `search` field and say what shows when `empty`. Give `nextCursor`, and the page is rendered again with it as `context.cursor` when the person reaches the end; the new rows come below.',
  ],
  do: [{ text: 'Open three kinds of screen.' }, { text: 'Reach the end of the list for more rows.' }],
  code: [
    { tab: 'Server', file: 'kinds.ts' },
    { tab: 'Component', file: 'example.tsx' },
  ],
  docs: [
    { title: 'Pages and their screens', path: '/docs/develop/interface#pages' },
    { title: 'Collections as blocks', path: '/docs/develop/components/collections' },
  ],
  test: [
    { choose: 'Kind', option: 'List' },
    { press: 'Open it' },
    { wait: 'Slow Sunday', seconds: 10 },
    { press: 'Back to the lesson' },
    { choose: 'Kind', option: 'Grid' },
    { press: 'Open it' },
    { press: 'Back to the lesson' },
    { choose: 'Kind', option: 'Tree' },
    { press: 'Open it' },
    { press: 'Back to the lesson' },
    { expect: 'text', text: 'Opened so far: list, grid, tree' },
    { expect: 'done' },
  ],
}
