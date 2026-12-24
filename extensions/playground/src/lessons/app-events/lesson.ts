import type { LessonMeta } from '../../kit/types'

const hooks = (...names: string[]) => names.flatMap((name) => [`hooks.${name}`, `hook:${name}`])

export const lesson: LessonMeta = {
  id: 'app-events',
  track: 'data',
  title: 'The app’s events',
  covers: hooks('onNavigate', 'onAppearanceChange', 'onVisibilityChange', 'onConnectionChange', 'onFavorite'),
  needs: ['listening.read'],
  runs: { web: true, desktop: true, phone: true, store: false },
  since: '0.1.14',
  explain: [
    'Client code hears what happens around it. `onNavigate` names the page shown, by kind and id, never what a person typed. `onAppearanceChange` tells the look; `onVisibilityChange`, the app in front or behind; `onConnectionChange`, the server lost or found; `onFavorite`, a mark the member made.',
    'Each observes, held to a rate. `onNavigate` and `onFavorite` need `listening.read`; the rest need nothing. Set at the top level of the client entry, a listener hears on every page until the extension is switched off; set in a component, only while its page is shown.',
  ],
  do: [
    { text: 'Turn on "Hear every page", then open an album.' },
    { text: 'Switch between light and dark.' },
    { text: 'Heart a song, or take the heart away.', optional: true },
  ],
  code: [
    { tab: 'client.ts', file: 'client.ts' },
    { tab: 'Component', file: 'example.tsx' },
    { tab: 'songstress.json', file: 'piece.json' },
  ],
  docs: [
    { title: 'The app’s events', path: '/docs/develop/data#the-apps-events' },
    { title: 'Client hooks', path: '/docs/develop/hooks#client-hooks' },
  ],
  test: [
    { expect: 'text', text: 'Nothing heard yet' },
    { change: 'Hear every page', to: true },
    { app: 'open album' },
    { expect: 'text', text: 'onNavigate: the album' },
    { app: 'appearance dark' },
    { expect: 'text', text: 'onAppearanceChange: ' },
    { expect: 'done' },
  ],
}
