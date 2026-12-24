// A view of the SDK's own that says how large it is: as its code first runs,
// and at each change. fixtures.ts builds it as `songstress build` builds a
// view (size.built.html), and the stub runs it through the app's real frame
// (e2e/stub/extension-view.spec.ts).

import { on, update, viewState } from 'songstress/view'

// Read once, by the first statement of the code: the app has said it by then.
const { view, size, theme } = viewState()
update('opened', { text: `${view}, ${theme.mode}, ${size.width} by ${size.height}` })

let told = 0
on('resize', ({ width, height }) => {
  told += 1
  update('now', { text: `${told}: ${width} by ${height}` })
})
