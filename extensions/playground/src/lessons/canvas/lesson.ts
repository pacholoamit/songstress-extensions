import type { LessonMeta } from '../../kit/types'

export const lesson: LessonMeta = {
  id: 'canvas',
  track: 'surfaces',
  title: 'Canvas',
  covers: ['Canvas'],
  runs: { web: true, desktop: true, phone: false, store: false },
  capability: 'canvas',
  elsewhere: {
    title: 'A canvas draws on the web and desktop apps',
    text: 'Open this lesson in the web app, or in the desktop app on Windows, on macOS 13.3 or later, or on Linux with WebKitGTK 2.46 or later. A phone, and an older Mac or Linux, show a line in the canvas’s place saying where it can be seen.',
  },
  since: '0.1.12',
  explain: [
    '`Canvas` is the one place an extension draws its own pixels, in client code: `draw(context, frame)` runs for each frame the app shows, at most 60 a second, in the extension’s worker, with a 2D or a WebGL 2 context. Two a tree at most.',
    '`onPointer` hears the pointer over it, in points from its top left. Under reduced motion it stops, unless its `motion` is `essential`. Add `songstress/sandbox/canvas` to `types` in tsconfig for the drawing types.',
  ],
  do: [
    { text: 'Tap the canvas three times.' },
    { text: 'Switch it to "WebGL 2", then tap it.' },
  ],
  code: [
    { tab: '2D', file: 'example.tsx' },
    { tab: 'WebGL 2', file: 'webgl.tsx' },
  ],
  docs: [
    { title: 'Canvas', path: '/docs/develop/canvas' },
  ],
  test: [
    { expect: 'text', text: 'Taps: 0 on 2D, 0 on WebGL 2' },
    { expect: 'text', text: 'Taps: 3 on 2D, 0 on WebGL 2' },
    { choose: 'Context', option: 'WebGL 2' },
    { expect: 'text', text: 'Taps: 3 on 2D, 1 on WebGL 2' },
    { expect: 'done' },
  ],
}
