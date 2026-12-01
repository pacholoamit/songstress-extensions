// A view of the SDK's own for the app's frame (the review of Phase C, I1): an
// honest view that changes many elements at once and often. fixtures.ts
// builds it as `songstress build` builds a view (rows.built.html), and the
// stub runs it through the app's real frame (e2e/stub/extension-view.spec.ts):
// it must live, every patch within the frame's count and pace.

import { update } from 'songstress/view'

// A hundred rows of a thousand characters in one go: more than one patch holds.
for (let n = 0; n < 100; n += 1) update(`row-${String(n).padStart(3, '0')}-title`, { text: 'x'.repeat(1000) })

// Fifty elements in one microtask thirty times a second; for the last second, a thousand.
let round = 0
const timer = setInterval(() => {
  round += 1
  const rows = round > 90 ? 1000 : 50
  for (let n = 0; n < rows; n += 1) update(`r${n}`, { text: String(round) })
  if (round < 120) return
  clearInterval(timer)
  update('out', { text: 'Done' })
}, 33)
