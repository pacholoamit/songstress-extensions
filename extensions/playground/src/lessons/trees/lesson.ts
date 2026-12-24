import type { LessonMeta } from '../../kit/types'

export const lesson: LessonMeta = {
  id: 'trees',
  track: 'collections',
  title: 'Trees',
  covers: ['Tree', 'TreeItem', 'screen:tree'],
  runs: { web: true, desktop: true, phone: true, store: false },
  since: '0.1.12',
  explain: [
    'A `Tree` holds nodes that hold nodes. A `TreeItem` takes what a list\'s row takes; `open` is how it stands at first, then the app keeps what the person opens and closes, and tells `onExpand`.',
    'A node can have nodes that come later: mark it `expandable` and ask for them as it opens. As a whole page, a tree screen answers the nodes under the one opened, in `context.node`: the Screen tab.',
  ],
  do: [{ text: 'Open the folder whose songs come later.' }, { text: 'Press one of its songs.' }],
  code: [
    { tab: 'Component', file: 'example.tsx' },
    { tab: 'Screen', file: 'screen.ts' },
  ],
  docs: [
    { title: 'Trees in the docs', path: '/docs/develop/components/collections#tree' },
    { title: 'Pages of nodes', path: '/docs/develop/interface#pages' },
  ],
  test: [{ change: 'Shared with you', to: true }, { wait: 'Night swim', seconds: 3 }, { press: 'Night swim' }, { expect: 'done' }],
}
