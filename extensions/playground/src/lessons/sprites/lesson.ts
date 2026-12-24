import type { LessonMeta } from '../../kit/types'

export const lesson: LessonMeta = {
  id: 'sprites',
  track: 'components',
  title: 'Sprites',
  covers: ['Sprite', 'spriteRuns', 'contributes:assets'],
  runs: { web: true, desktop: true, phone: true, store: false },
  since: '0.1.13',
  explain: [
    'A `Sprite` plays one row of a picture of frames, each the same size, from the package\'s own assets. `rate` is frames a second; `durations` gives each frame its own milliseconds instead.',
    'A row that does not `loop` stops on its last frame, or goes on to `then`: "wave once, then idle". `spriteRuns` reckons how long a run lasts. Where the person asks for less motion, the apps hold the first frame, as `playing={false}` does.',
  ],
  do: [{ text: 'Press "Wave once, then idle".' }, { text: 'Hold a sprite still with playing off.' }],
  code: [{ tab: 'Component', file: 'example.tsx' }],
  docs: [
    { title: 'Sprites in the docs', path: '/docs/develop/components/content#sprite' },
    { title: "Your package's own images", path: '/docs/develop/components#your-packages-own-images' },
  ],
  test: [{ press: 'Wave once, then idle' }, { wait: 'Waved once, now idle', seconds: 3 }, { change: 'Playing', to: false }, { expect: 'done' }],
}
