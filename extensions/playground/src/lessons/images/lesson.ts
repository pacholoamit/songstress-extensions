import type { LessonMeta } from '../../kit/types'

export const lesson: LessonMeta = {
  id: 'images',
  track: 'components',
  title: 'Images',
  covers: ['Image', 'Cover', 'contributes:assets'],
  runs: { web: true, desktop: true, phone: true, store: false },
  since: '0.1.12',
  explain: [
    '`Image` draws a picture from one of three places: an https address, which the app fetches through your server and never from the device; one the package carries, declared in `contributes.assets`; or a file of the extension\'s own, by its name.',
    'A picture that is not there is drawn as an empty frame, as the file is until you add one. `shape` is `square`, `wide` or `circle`. `Cover` draws something of the library by its id, as Songstress draws covers.',
  ],
  do: [{ text: 'Draw the picture from each of the three sources.' }, { text: 'Try each of the three shapes.' }],
  code: [
    { tab: 'Component', file: 'example.tsx' },
    { tab: 'songstress.json', file: 'piece.json' },
  ],
  docs: [
    { title: 'Images in the docs', path: '/docs/develop/components/content#image' },
    { title: "Your package's own images", path: '/docs/develop/components#your-packages-own-images' },
    { title: 'Covers in the docs', path: '/docs/develop/components/content#cover' },
  ],
  test: [
    { choose: 'Source', option: 'An address' },
    { choose: 'Source', option: 'A file' },
    { choose: 'Shape', option: 'square' },
    { choose: 'Shape', option: 'circle' },
    { expect: 'done' },
  ],
}
