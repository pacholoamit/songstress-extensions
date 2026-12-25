# Components: pages, panels and status items in JSX

SPEC §10, Components. A page, a panel or a status item is a tree of Songstress's own parts. `songstress/ui` writes
that tree as JSX: each component emits one node, its props the node's, and every app draws it in its own look. An
extension never chooses a colour, a font or a pixel, except on its own `Canvas`.

- [Set up](#set-up)
- [The components](#the-components)
- [Handlers](#handlers)
- [Client code: state, mounted](#client-code-state-mounted)
- [Following the player](#following-the-player)
- [Server code: one pass](#server-code-one-pass)
- [A canvas](#a-canvas)
- [Testing](#testing)
- [What trips people](#what-trips-people)

## Set up

The starter's `--template components` (and `full`) has it all. In an existing extension:

- `tsconfig.json` gains `"jsx": "react-jsx"` and `"jsxImportSource": "songstress/ui"` (the editor, `tsc` and Vitest
  read them; `songstress build` compiles JSX the same way with no `tsconfig.json`).
- A file that draws JSX is `.tsx` (`src/counter.tsx`, `src/counter.test.tsx`). Its entry imports it as any part:
  `import './counter'`.
- `engines.songstress` is `^0.1.12` or later: the components and the nodes they emit came with it.

```tsx
import { songstress } from 'songstress/client'
import { Button, Stack, Text, useState } from 'songstress/ui'

function Counter() {
  const [count, setCount] = useState(0)
  return (
    <Stack gap="medium">
      <Text style="title">{count}</Text>
      <Button title="Add one" icon="add" emphasis="primary" onPress={() => setCount((was) => was + 1)} />
    </Stack>
  )
}

songstress.ui.pages.register('counter', () => <Counter />)
```

## The components

Each has an example in the API reference (https://songstress.app/docs/develop/reference/ui/).

| For | Components |
|---|---|
| Layout | `Stack`, `HStack` (beside one another), `Grid`, `Box` (`plain`, `card`, `inset`), `Section`, `Spacer`, `Divider`, `Collapsible`, `Tabs` with `Tab` |
| What shows | `Text` (six styles: `title`, `heading`, `body`, `caption`, `label`, `code`), `ProseText`, `Glyph` (an icon, by name), `Image`, `Sprite`, `Cover`, `Badge`, `Progress`, `Callout` (a banner across the top of a block), `Empty`, `Skeleton` |
| Controls | `Button`, `IconButton`, `Menu` with `MenuOption`, `Switch`, `Checkbox`, `Slider`, `Select`, `Segmented`, `TextInput`, `SearchField`, `DatePicker` |
| Collections | `List` with `ListItem`, `Table`, `Tree` with `TreeItem`, `Shelf` with `MediaCard` |
| The library | `SongItem`, `AlbumItem`, `ArtistItem`, `PlaylistItem` (by library id, drawn as Songstress draws them, with their own menus), `PlayButton` |
| Pixels of its own | `Canvas` (client code, the web and the desktop) |

- Room is a step (`Space`: `none`, `xsmall`, `small`, `medium`, `large`, `xlarge`), colour a meaning (`tone`:
  `default`, `muted`, `accent`, `success`, `warning`, `danger`, `info`), a button's weight an `Emphasis` (`primary`,
  `secondary`, `quiet`, `danger`). Never a pixel.
- Every component takes `key` (its name among its siblings: it keeps its place and what was typed), `grow` (it takes
  the room left in an `HStack`) and `width` (`fill` or `hug`).
- Each `ListItem`, `MediaCard`, `TreeItem` and table row has an `id`, a text unique in its list: one with none is
  drawn by no app, and the SDK's log names the list and the rows to give one (API 0.1.17).
- A component of the extension's own is a function of props that answers these. A node written by hand is kept
  inside an element as written, so a tree can be built from both.
- Icons are `ICON_NAMES` (`add`, `album`, `headphones`, `music`, `refresh`, `settings`, `trash`…).
- The library's components take a library id. Client code learns ids from the player (`usePlayer`,
  `songstress.queue.get`), from a panel's context (the song, album, artist or playlist of the page it stands on),
  from the library's lists it reads itself from API 0.1.14 (`library.listSongs`, `listAlbums`, `listArtists`,
  `listPlaylists`, with `library.read`; `getSong`, `search` and the other reads are the server's), or from a server
  command run with `commands.execute`.
- A picture of the package's own (`Image`'s `source={{ asset: 'assets/mark.png' }}`, and every `Sprite`) is a file
  the manifest declares in `contributes.assets` with its real size: PNG, JPEG or WebP, 4 MiB at most, still (no
  animated PNG or WebP), and 4,096 by 4,096 pixels for all of them together, `"songstress": "^0.1.12"`. A path the
  manifest does not declare shows nothing; `songstress check` warns of a file that is not the size it says or is
  animated (`ASSET_IMAGE`), or of a file or a set of images too large (`ASSET_TOO_LARGE`).

## Handlers

`onPress`, `onChange`, `onSubmit`, a tab's `onSelect`, a tree's `onExpand` and a menu option's `onSelect` take an
action (`{ type: 'refresh' }`, `{ type: 'invoke', command: 'save' }`, `{ type: 'navigate', to: { page: 'night' } }`,
`{ type: 'toast', message: 'Saved' }`) or, **in client code only**, a function. The function is called with the value
the person chose (a switch's `boolean`, a field's `string`, a slider's `number`) and may answer an action for the app
to carry out.

```tsx
import { Button, confirmed } from 'songstress/ui'

const forget = (
  <Button title="Forget every play" emphasis="danger" onPress={confirmed({ title: 'Forget every play?', confirm: 'Forget', destructive: true }, { type: 'invoke', command: 'forget' })} />
)
```

`confirmed(question, then)` asks first; `then` is an action or a function. Around an action it answers a
`ConfirmAction`, itself an action, so it is a handler in a server file too. On the server an `invoke` handler runs
its command with the value as `input.value`.

A tree's node: `open` is how it stands at first. The app keeps what the person opens and closes, and tells
`onExpand` `{ id, open }`; the tree's `open` does not take it back. A lazy node is `expandable` with its children
not loaded: `{list?.map(...)}` while `list` is undefined, or an empty list, is no children, and the node still opens
(API 0.1.17; before it, write no children at all).

## Client code: state, mounted

A renderer of the client entry that answers an element is **mounted**: kept while the person has the page, panel or
status item open. A change of state renders it again in the sandbox, and the app gets the new tree at once (at most
30 times a second, only when it differs). No round trip to the server.

- **State and effects**: `useState`, `useReducer`, `useRef`, `useMemo`, `useCallback`, `useEffect` (cleaned up when
  the person leaves), and `useAsync(load, deps)` for a promise (`data`, `error`, `loading`).
- **Songstress, followed as it changes**: `usePlayer()` (needs `listening.read` and the client hooks it follows,
  listed in `hooks.client`: `onPlay`, `onPause`, `onTrackChange`, `onSeek`, `onVolumeChange`, `onProgress`;
  `check` warns with `PLAYER_HOOKS_UNLISTED` otherwise), `useSetting(key)`, and `useStored(key, initial)`, the
  extension's store (needs `storage`): `[value, set, loading]`, what is set shown at once and written, and live on
  every surface and app of the member (0.1.16).
- **Stores** (0.1.16, zustand inside the SDK): `createStore(initial, actions?)` for state shared by a surface's
  components; `createStoredStore(key, initial, actions?, options?)` for the member's state kept under `key` and live
  everywhere (every surface, their other apps, a write by the server code); `useStore(store, selector?, equality?)`
  reads either, `useHydrated(store)` says the first read answered, `useConfirmed(store)` whether the server has
  every change made on the device (false while they wait offline; 0.1.18), `shallow` compares a picked object.
  Define a store once at module level; the SKILL's "State" section says which to reach for.
- A status item may be a component: a function answering the item (`StatusContent`, from `songstress/client`),
  registered as `songstress.ui.status.register('timer', () => <Minutes />)`, no cast needed.
- A render that throws, or goes over `UI_CAPS`, keeps the last tree on screen and logs why. Fix the log line.
- Keep state that must outlive the page in `useStored` or `songstress.storage`: a mount ends when the person leaves,
  and when the extension's sandbox ends. The app may start client code again at any time (on Android another
  extension's runaway can end every extension's, as the web views share one renderer; a phone stops it while the
  app is behind and starts it in front), and each mount then starts again at its first state: a value kept in
  `useState` is back at its start, one in `useStored` is not, and a module's variables are new.
- A mounted component needs no `songstress.ui.refresh`: its state redraws it. A refresh draws a target again once
  a second at most from the server entry (an ask inside it is drawn when it ends); from client code at
  once, coalesced while a render is on its way. Either way it never drives a live display: state does.

## Following the player

Something that reacts to the music (a pet, a line about the song, a visualiser) is a mounted component that reads
the player when it mounts and follows it after. The app may start the code again in the middle of a song, and the
component is mounted afresh then, so:

- Derive what shows from `usePlayer()` at each render: `song`, `playing`, `positionS` and the rest, `undefined`
  until known (and always without `listening.read`). The manifest lists the client hooks it follows.
- Keep what the person chose with `useStored()` or a stored store: it follows a change made on a page, in another app
  or by the server code by itself. Never carry it in a `ui.post` message (a signal only an app running at that moment
  hears).
- Hear a moment no state holds (a like, a song that failed) with a hook listened to inside `useEffect`, disposed
  when the mount ends.

```tsx
import { songstress } from 'songstress/client'
import { Text, useEffect, usePlayer, useState } from 'songstress/ui'

// The manifest asks for listening.read and lists onPlay, onPause, onTrackChange and onFavorite under hooks.client.
function Dancer() {
  const player = usePlayer()
  const [loved, setLoved] = useState<string | null>(null)
  useEffect(() => {
    const listener = songstress.hooks.onFavorite((item, event) => {
      if (item.type === 'song' && event.favorite) setLoved(item.song.id)
    })
    return () => listener.dispose()
  }, [])
  if (!player?.song) return <Text>Resting</Text>
  const { song } = player
  if (loved === song.id) return <Text style="title">{`Loves ${song.title}`}</Text>
  return <Text>{player.playing ? `Dancing to ${song.title}` : 'Waiting for the music'}</Text>
}

songstress.ui.overlays.register('dancer', () => <Dancer />)
```

Not this: hooks at the top level of the module writing a variable the component reads (`let now = null;
songstress.hooks.onPlay((song) => { now = song })`). Code started again holds none of it, and shows nothing of what
plays until the hook it reads the song from fires again: a paused song, or one already playing, may wait long.
Test the start too: a mock host seeded with a song
playing (`player: { queue: [song], index: 0, playing: true }`), the entry imported, the component mounted, and what
plays expected with no hook emitted.

## Server code: one pass

A server renderer that answers an element renders it **once**: state as first given, `useAsync` loading, no effect.
Its handlers are actions; a function is refused (`not-available`). Start a server file that draws JSX with

```ts
/** @jsxImportSource songstress/ui/server */
```

and the types refuse a function handler on Songstress's components at compile time. Put state on the client: a page
with `render: "client"` in the manifest.

## A canvas

`Canvas` draws pixels of the extension's own in client code: `draw(context, frame)` for each frame the app shows (at
most 60 a second, none out of sight), on a 2D context or, with `context="webgl2"`, a WebGL 2 one. The canvas is clear
at the start of every `draw`; `frame` is `width`, `height` (points), `pixelRatio` and `time` (milliseconds since it
first drew). `onPointer` hears the pointer. `height` is required (32 to 720; a canvas under 32 is left out), and
`description`, what a screen reader says. `motion="essential"` keeps it moving when the person asks for reduced
motion.

```tsx
// tsconfig.json's `types`: ["songstress/sandbox", "songstress/sandbox/canvas"]
import { Canvas } from 'songstress/ui'

const dot = (
  <Canvas
    height={80}
    description="A dot that moves"
    draw={(context, frame) => {
      context.fillStyle = '#e50043'
      context.fillRect(((frame.time % 2000) / 2000) * frame.width, frame.height / 2 - 4, 8, 8)
    }}
  />
)
```

- Only the web, the Windows desktop, the macOS desktop from 13.3 and the Linux desktop with WebKitGTK 2.46 or later
  draw one. Read `client.capabilities.canvas` (the render context's `client`, or `songstress.host.info()`) and draw
  something else where it is false: the phones show a line saying where it can be seen.
- Two canvases a tree at most; never on the server. A `draw` that throws three times in a row stops until the next
  render. `songstress/sandbox/canvas` names a worker's other globals too (`fetch`…): they are not there, and a
  `types` entry holds for the whole project, so `fetch` then compiles in every file. Keep the drawing files in a
  `tsconfig.json` of their own, or remember it.

## Testing

Mount and press, as an app does:

```tsx
import { createMockHost } from 'songstress/testing'
import { expect, it, vi } from 'vitest'
import manifest from '../songstress.json'

it('adds one at each press', async () => {
  const host = createMockHost({ manifest, side: 'client' })
  vi.resetModules()
  await import('./counter')
  const page = await host.mount('page', 'counter')
  await page.press('Add one')
  expect(JSON.stringify(page.tree)).toContain('"text":"1"')
  await page.unmount()
  host.remove()
})
```

- `host.mount(kind, id, context?)` mounts what an entry registered; `mount(<Component />)` from `songstress/testing`
  mounts an element. Both answer a `Mounted`: `press(name)`, `change(name, value)`, `submit(name?)` (by key, id, label
  or title, the first that names one part; each answers the action the app would carry out next, a field's `submit`
  with what `change` typed), `draw(name, context)` and `pointer(name, { kind, x, y })` for a canvas, `rerender`,
  `unmount`, `tree`, `renders`, `error`.
- A press answers the action and carries out what an app carries out with no person and no device (0.1.17): a
  `play` or a `queue` on `host.player`, with the hooks an app tells then (`onTrackChange`, `onPlay`,
  `onQueueChange`, as after the code's own asks of the player); a `navigate` into `host.navigated` (a `catalog` page of an undeclared source throws); a `refresh`,
  rendered again; a `confirm`, answered yes. A use
  of a control client code hears is a person's press; a status item is pressed by its text, as its pill (0.1.18). A server page's control answers its `invoke`, which
  the app would run: the test runs it, `host.run(action.command, action.input)`, and the page is rendered again once
  it ends, as an app draws it (0.1.17; not after a `navigate`, nor after a text field's or a slider's change): read
  `tree` straight after. A question a command answers is shown until the test runs its command with the `answer`, or
  closes it unanswered with `host.dismiss()` (0.1.18): nothing more runs, and the page is rendered once. A `ui.refresh` the code makes renders every held target it names, for the member it names
  (client code's: its own app's), as the apps do; none held, nothing.
- `tree` of a page, a panel or an overlay is the reader's answer, `{ ok: true, tree }` (the screen is
  `page.tree.tree`) or `{ ok: false, reason }`; of a status item, the item or null. `drawn` (0.1.18) is the same
  for every kind: the screen, the panel, the overlay or the status item itself, or null when none is drawn.
- `subscribe(changed)` (0.1.18) tells each change of `tree`, `renders` or `error`, as the app's mounted session does:
  wait for a change the code makes later on that word (`dispose()` it after), never by re-reading the tree on a timer.
  `await target.until(({ drawn }) => ...)` (0.1.18) is that wait in one line: at once when it holds, else at the
  change that makes it hold; it rejects when the target is unmounted first.
- A JSX `key` is a name, and it comes before the title: two lists keyed by the same values make each key name two
  parts (key them apart). A search field left with Songstress's own label is named "Search".
- A disabled control, a value of the wrong kind, a name two parts share or none has: each throws, saying what the tree
  holds.
- After `vi.resetModules()` the entry's import brings a second copy of `songstress/ui`: mount what it registered with
  `host.mount`. A component of the entry inside JSX of the test's own is refused ("A hook of songstress/ui ran outside
  a component this copy of songstress/ui renders").

## What trips people

- **A function handler on the server** (`not-available`): use an action, or move the page to client code.
- **A canvas or a function in a tree a client answers in one pass** (an app that does not mount): it is left out and
  logged once. Draw it for a mounted target.
- **State in a module variable** is shared by every mount and lost when the code starts again: use hooks and
  `useStored`, and read the player with `usePlayer()` ([Following the player](#following-the-player)).
- **A `ui.refresh` at each event**: from the server entry a target is drawn again once a second at most. Let a mounted
  component's state redraw it.
- **A `refresh` or a `ui.refresh` after a command's own change**: a server page is drawn again once a command run from
  it ends (0.1.17). Answer the `toast` alone; call `ui.refresh` only where `context.client?.capabilities.redraws` is
  not true (an app older than 0.1.17).
- **A colour, a font, a size in pixels**: there is no prop for them. Say a `tone`, a `style`, a step.
- **`usePlayer` that never moves**: list its client hooks in the manifest and ask for `listening.read`.
- **`engines.songstress` below `^0.1.12`**: `check` warns of each component and hook imported, and each node only
  vocabulary 3 has written by hand (`ENGINE_UI_NEWER`): raise it to `^0.1.12`, or an older server takes the
  extension and draws "needs a newer app".
