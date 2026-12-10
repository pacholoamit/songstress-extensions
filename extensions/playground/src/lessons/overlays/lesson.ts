import type { LessonMeta } from '../../kit/types'

export const lesson: LessonMeta = {
  id: 'overlays',
  track: 'surfaces',
  title: 'Overlays',
  covers: ['ui.overlays.register', 'ui.overlays.show', 'ui.overlays.hide', 'readOverlay', 'menu:overlay/menu', 'contributes:overlays', 'when:overlay'],
  runs: { web: true, mac: true, phone: false, store: false },
  capability: 'overlays',
  elsewhere: {
    title: 'Overlays draw on the web and Mac apps',
    text: 'Open this lesson in the macOS app or the web app, in any browser but Firefox. A phone draws no overlay: what an extension shows there goes in a panel, a status item or a page.',
  },
  since: '0.1.13',
  explain: [
    'An overlay is a box above Songstress’s pages, up to two an extension, of a declared `size`, starting at its `anchor`. The person moves it and hides it; `interactive` lets it take the pointer.',
    '`ui.overlays.show` and `hide` are code’s word on whether it shows. Its name chip’s menu is `overlay/menu`, whose `when` reads `overlay`, the overlay’s id. A test reads its answer with `readOverlay`, as an app does.',
  ],
  do: [
    { text: 'Turn on the overlay, then press its "Done".' },
    { text: 'Finish it from its name chip’s menu.' },
    { text: 'Hide it from code, then show it again.' },
  ],
  code: [
    { tab: 'Server', file: 'server.ts' },
    { tab: 'Component', file: 'example.tsx' },
    { tab: 'Test', file: 'overlay.test.ts' },
    { tab: 'songstress.json', file: 'piece.json' },
  ],
  docs: [
    { title: 'Overlays', path: '/docs/develop/overlays' },
    { title: 'Testing', path: '/docs/develop/testing' },
  ],
  test: [
    { change: 'Turn on the practice overlay', to: true },
    { expect: 'text', text: 'Finished from: action' },
    { expect: 'text', text: 'Finished from: action, menu' },
    { press: 'Hide it from code' },
    { press: 'Show it from code' },
    { expect: 'done' },
  ],
}
