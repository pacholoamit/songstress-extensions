# Everything the API has, by name

An index of what an extension can declare and call, one line each, so nothing is missed. The shapes, limits and
rules are in `node_modules/songstress/SPEC.md` (the section named on each line) and the generated reference,
<https://songstress.app/docs/develop/reference/songstress/>. This file is held to the SDK by its tests: a key, a
permission, a hook or a namespace the SDK gains fails them until it is named here.

## What a manifest contributes (`contributes`, SPEC §5)

| Key | What it adds |
|---|---|
| `commands` | Named actions the code carries out, run from a menu, a button or other code |
| `menus` | Where commands show: a song's, an album's, an artist's or a playlist's menu, the queue, the player, the sidebar, the settings page |
| `settings` | What a person configures, by `scope`: `server`, `user` or `device` |
| `pages` | Screens of the extension's own, drawn from a tree; `sidebar` gives one an entry in the apps' navigation |
| `panels` | A tree inside one of Songstress's own screens (now playing, home, an artist, an album, a playlist) |
| `status` | A few words and an icon (or a sprite) in the player bar of the web and the desktop (the phones draw none), from a renderer, or set from code with `ui.status.set`; set from code from 0.1.13 |
| `sidebar` | Up to five entries in the sidebar's Extensions section, each a page, a view or a command, with a badge code sets (`ui.sidebar.setBadge`); from 0.1.13 |
| `overlays` | Up to four floating boxes above the app's pages, from components or an in-app view, which the person places and hides and code shows and hides (`ui.overlays`), on the web and the desktop: the phones draw none; from 0.1.13 |
| `context` | Keys code sets (`ui.context.set`) that conditions read as `ctx.<key>`; from 0.1.13 |
| `views` | The extension's own HTML page, opened apart from the app, with no API; with `inApp`, drawn inside the app in Chromium browsers on a computer and the Windows desktop (in the browser elsewhere), its code in a worker (`songstress/view`); in-app from 0.1.13 |
| `assets` | The package's own images (PNG, JPEG, WebP, 4 MiB each, 200 at most), shown by path in a tree: `{ asset: 'assets/pet.webp' }` as an `Image`'s or a `Sprite`'s source; from 0.1.12 |
| `themes` | Colours for every app (SPEC §12) |
| `providers` | Sources Songstress asks beside its own: search, lookup, links, lyrics, metadata, artwork, artistInfo, scrobble, recommend, play, download (SPEC §11) |
| `jobs` | Work on the server, run by `every`, by the clock (`at`) or by code, shown in Activity; carried out from 0.1.11 |
| `routes` | JSON endpoints for signed-in members under the extension's own prefix; served from 0.1.11 |
| `signIn` | A sign-in to the service it reaches, the server's or each member's |

## Permissions (`permissions`, SPEC §8)

| Name | What it unlocks |
|---|---|
| `network` | `net.fetch` to the hosts it names |
| `network.local` | `net.fetch` to the user's own network, server code only, and `play`, `download` and picture addresses there (from 0.1.17); the admin confirms twice |
| `library.read` | Reading the library (`library.get…`, `search`; `list…` pages and `getLyrics` on either side from 0.1.14) and the library's hooks |
| `users.read` | The members' ids and names (`users.*`) |
| `listening.read` | A member's plays as they happen, their likes, what they play now (`listening.now`), the page of Songstress they have open, the player's state and the queue, and the song playing in a status item's, an overlay's and a now-playing panel's context (from 0.1.14); each member says yes for themselves |
| `listening.playlists` | A member's own playlists, private ones too (`library.getPlaylist`, `getPlaylistSongs`, `listPlaylists` with `{ userId }`, beside `library.read`); each member says yes for themselves, apart from `listening.read`; from 0.1.11 |
| `listening.history` | A member's past: `listening.history`, `listening.top`, a list in their `playCount` or `lastPlayed` order; each member says yes for themselves; from 0.1.14 |
| `library.write` | Changing a member's library in their name, server code only: `library.setFavorite`, `setRating` and their own playlists (never a smart one or another's); each member says yes for themselves; from 0.1.14 |
| `library.acquire` | Asking for songs in a member's name, on their daily limit (`library.acquire`), server code only; each member says yes for themselves; from 0.1.14 |
| `player.control` | Playing, pausing, skipping, seeking, volume, shuffle, repeat, `playSongs` (only after a press, or on an empty queue), and the queue's songs still to come on the device; each member says yes for themselves from 0.1.18 (before, the admin's grant was everyone's) |
| `providers` | Registering providers |
| `routes` | Registering routes |
| `jobs` | Registering and starting jobs |
| `storage` | The extension's own store, and each member's part of it |
| `secrets` | Secrets and the sign-in's tokens |

A call that needs a permission nobody granted rejects with `permission-denied`. A register that needs one the
manifest asks for and nobody granted yet (a hook, `jobs.register`, `routes.register`, `providers.*.register`,
`signIn.register`; in an app, one of the six a member grants without that member's yes) is unheard: it registers
nothing and throws nothing, the rest of the entry runs, and the host says so once for each permission (the
extension's log, the mock's `console.warn`): `unheard: jobs.register needs the jobs permission,
which is not granted: registers that need it register nothing until it is`. When it is granted Songstress starts the
entry again with it, so the register lands (0.1.17). One whose permission the manifest does not ask for throws at
once on the server, naming the permission to add, and the entry does not load; in an app a hook of one is unheard
instead, and the log names the permission to add. Keep registers at the top level: no
guard on `host.permissions()` is needed around them.

## Hooks (`hooks.server`, `hooks.client`, SPEC §7)

They observe and never block; list each under the entry that listens, with its permission. A server hook is
**live** (told at once, at most once, never kept), **reliable** (kept a week and told at least once, in the order
it happened) or **gathered** (`onPlaylistChange`, `onLibraryChange`: gathered first, then kept as reliable; `overflow`
says changes were lost, so read again). Each extension hears its events one at a time, in order. Where it tells what a member did, that
member's own yes (`listening.read`) is needed too.

| Hook | Side | Permission | When it fires |
|---|---|---|---|
| `onPlay` | both | `listening.read` | On the server, a member started a song (live; may be missed); in an app, this device's player started or went on after a pause |
| `onScrobble` | server | `listening.read` | A play counted: half the song or four minutes; offline plays arrive later (reliable) |
| `onFavorite` | both | `listening.read` | A member liked or unliked something, once a mark changed (in an app: the member there, from 0.1.14); from 0.1.11 |
| `onRating` | server | `listening.read` | A member gave a song, an album or an artist stars, or took them away; from 0.1.11 |
| `onPlaylistChange` | server | `library.read` | A public playlist was made, changed or removed, as members see it (a private one is never told; gathered; `event.overflow`: read the playlists again); from 0.1.11 |
| `onLibraryChange` | server | `library.read` | Songs were added, changed or removed, by id, in batches (gathered; `change.overflow`: read the library again); from 0.1.11 |
| `onScanComplete` | server | `library.read` | A library scan finished, with its totals; from 0.1.11 |
| `onAcquired` | server | `library.read` | A song came in through acquisition (who asked, by id, only with their `listening.read` yes, never while they listen privately); from 0.1.11 |
| `onAcquireFailed` | server | `library.read` | A song was looked for and could not be brought in; from 0.1.11 |
| `onUserChange` | server | `users.read` | A member joined, changed the name they show, or left; from 0.1.11 |
| `onJamChange` | server | `users.read` | A Jam started, a member joined or left it, or it ended (members by id only with their `listening.read` yes, the rest in `others`); from 0.1.11 |
| `onInstall` | server | none | The extension was installed: told once, when its code first runs; from 0.1.11 |
| `onUpdate` | server | none | The extension was updated, with the version before; from 0.1.11 |
| `onEnable` | server | none | An admin switched it on: what happened while it was off is never told it, it hears this and what follows (a failure's stop keeps its place); from 0.1.11 |
| `onDisable` | server | none | An admin is switching it off: told before its code stops, which waits up to 10 s (live); from 0.1.11 |
| `onUninstall` | server | none | An admin is removing it: the last word, up to 10 s, to clean up (live); from 0.1.11 |
| `onPause` | client | `listening.read` | The player paused |
| `onTrackChange` | client | `listening.read` | The song changed (null when the player stops) |
| `onSeek` | client | `listening.read` | The listener moved in the song |
| `onVolumeChange` | client | none | The volume changed |
| `onQueueChange` | client | `listening.read` | The queue changed |
| `onProgress` | client | `listening.read` | The position moved on: at most once a second, while a song plays |
| `onMessage` | client | none | The extension's own server code sent this member's apps a message (`ui.post`); from 0.1.11 |
| `onPlaybackState` | client | `listening.read` | Waiting for the audio, a song ended, or one failed; from 0.1.14 |
| `onShuffleChange` | client | `listening.read` | Shuffle turned on or off; from 0.1.14 |
| `onRepeatChange` | client | `listening.read` | Repeat changed; from 0.1.14 |
| `onLyricsLine` | client | `listening.read` | The synced line being sung changed (null between lines); from 0.1.14 |
| `onNavigate` | client | `listening.read` | Another page of Songstress shows, by kind and id (never typed text, never another extension's page); from 0.1.14 |
| `onAppearanceChange` | client | none | Dark or light, or the theme, changed; from 0.1.14 |
| `onVisibilityChange` | client | none | The app came to the front or went behind; best effort when it goes behind (at most 250 ms before the app stops the code); from 0.1.14 |
| `onConnectionChange` | client | none | The device lost or found its server; from 0.1.14 |

## The API's namespaces (`songstress.<name>`, SPEC §9)

| Namespace | Entry | What it holds |
|---|---|---|
| `hooks` | both | The listeners above |
| `commands` | both | `register`; `execute` in client code |
| `ui` | both | `pages`, `panels`, `status` and `overlays` renderers (`register`); `notify`; `refresh`, a page, panel, status item or overlay drawn again, once a second at most (an ask inside it is drawn when it ends); `status.set`, `overlays.show` and `hide`, `sidebar.setBadge`, `context.set` (0.1.13, [surfaces.md](surfaces.md)); on the server `post`, a message to a member's open apps (64 KiB, 300 a minute; from 0.1.11); in client code `views.post` to an in-app view (0.1.13) and `navigate`, only after a press (0.1.14); a `navigate` (the action or the call) to `{ extension: 'settings' }` opens the member's page of the extension in Settings (their settings and sign-in), `{ extension: 'manage' }` the admin's in Manage, nothing for a member (0.1.17), `{ extension: 'privacy' }` Settings ▸ Privacy at what it asks of them, where they say yes to a permission (0.1.18) |
| `settings` | both | `get`; `onChange`, a change to a setting the code reads, with what `get` answers then (cleared, its default): in an app each save of the member's own or the server's (never a secret) and of this device's; on the server (0.1.17) each save that changed what `get` answers, after it is kept, `{ key, value }` with `userId` for a member's own and a secret's value too, told as a hook is (once, to one instance, one at a time with the hooks, dropped past 64 waiting): read with `get` where it matters |
| `storage` | both | `get`, `read` (value and `revision`; 0.1.16), `patch` (a JSON Merge Patch merged on the server, answering the merged value; 0.1.16), `set` (`{ ifRevision }` makes it conditional, answering a `StoreWrite`; 0.1.16), `delete`, `keys`; offline in an app of 0.1.18, a read or a write is answered from the device's copy with `confirmed: false` while changes wait there (`StoredValue`, `StoreWrite`); `files` (`list`, `read`, `write`, `delete`: 16 MiB a part, an image shown as `{ file }`, the `upload` action fills it; 0.1.14); client `onChange` (`StorageChange`: a key of the member's part changed elsewhere, with its `revision`; no key when the app reconnected; no permission; 0.1.16) |
| `net` | both | `fetch`, under `network`; on the server `sha256` and `hmacSha256` (hex, no permission; 0.1.14) |
| `host` | both | `info`: the API version and the side; in client code the app too (`client`: its platform, the vocabulary it draws, its `capabilities`, `redraws` from 0.1.17: a server page drawn again after its command); `permissions()` (0.1.17): each permission asked, `granted`, `ask-member` or `ask-admin` (in an app the member signed in; on the server `{ userId }`, or the admin's grants alone), so code says "allow it" instead of waiting for a hook that never fires |
| `secrets` | server | Secrets, a member's own with `{ userId }` |
| `providers` | server | `<kind>.register` for each provider kind |
| `jobs` | server | `register`; `start(id, input, { after, userId })`; a run's `progress` and `again(after)` (0.1.11) |
| `routes` | server | `register` |
| `signIn` | server | `register` |
| `library` | server; reads on the client too (0.1.14) | Songs, albums, artists and search; `getPlaylist` and `getPlaylistSongs` from 0.1.11 (public ones, or with `{ userId }` and their yes a member's own and the server's shared ones); `listSongs`, `listAlbums`, `listArtists`, `listGenres`, `listPlaylists`, `getLyrics` on either side, and in a member's name `setFavorite`, `setRating`, `createPlaylist`, `updatePlaylist`, `addToPlaylist`, `removeFromPlaylist`, `movePlaylistSong`, `deletePlaylist`, `acquire` (0.1.14) |
| `listening` | both | A member's `history` and `top` (`listening.history`), and what they play `now` (`listening.read`); 0.1.14 |
| `users` | server | `get`, `list` |
| `player` | client | The device's player: state and control; `setVolume`, `setShuffle`, `setRepeat`, `playSongs` (0.1.14) |
| `queue` | client | `get`, `add`; `remove`, `move`, `clear`: only what is still to come (0.1.14) |

What is not there reads `undefined`, on both sides: `storage.get` of a key never set, a setting with neither a value nor
a default, `secrets.get`, `commands.execute` of a command that left no `value`. The reads typed `| null`
(`library.getSong` and the rest that read one thing, `listening.now`, `storage.files.read`, `users.get`) answer `null`.
A `null` that was kept is a `null`. A server before 0.1.18 answers server code `null` for all of it, so when the range
takes one, read with `??` or compare with `== null`, never `=== undefined`. A command run with no input is handed
`null`.

## The kit

- `songstress/server` and `songstress/client`: the API of each entry, and the server's helpers (`fetchJson`,
  `registerCatalog`, `KeptValue`, `bestMatch` and the rest).
- `songstress/ui`: the components a page, a panel or a status item is written with in JSX, and their hooks
  ([components.md](components.md): `Stack`, `Text`, `Button`, `List`, `SongItem`, `Canvas` and the rest; `useState`,
  `useEffect`, `useAsync`, `usePlayer`, `useSetting`, `useStored`; `confirmed`); and the reader every app reads a
  tree with (`readScreen`, `readPanel`, `readStatus`, `readAction`, also alone as `songstress/ui/reader`),
  `UI_CAPS`, the JSON readers, and the icon set (`ICON_NAMES`). `songstress/ui/server` is the JSX of a server file.
- `songstress/view`: an in-app view's code, in its worker (`on`, `update`; [surfaces.md](surfaces.md)).
- `songstress/sandbox` and `songstress/sandbox/canvas`: the sandbox's globals for the compiler, and a canvas's
  drawing types.
- `songstress/testing`: `createMockHost`, with `emit`, `run`, `render`, `mount`, `runJob`, `request` and `provider`
  (and a free `mount(<Component />)`: `press`, `change`, `submit`, `draw`, `rerender`, `unmount`); it keeps
  `started` (the runs `jobs.start` queued), `posts` (the messages `ui.post` sent), `requests` (each `net.fetch`) and
  `calls`, hands back what code registered (`registered`), and reads what code set on the surfaces (`surface()`).
  From 0.1.14 it takes a `library` and a `player` to answer from, and has `library`, `player`, `navigated`,
  `files()`, `press()` and `upload()` (data.md). `openView` holds an in-app view as its frame does.
  `versions: { app, server }` plays an older app or server (0.1.16); one that `manifest.engines` leaves out throws, as
  Songstress would run nothing of the entry there (0.1.18). From 0.1.17,
  `setSetting(key, value, { userId? })` saves a setting as Settings does (`settings.onChange` hears it as each side
  tells it), and `setGranted(permissions, { userId? })` changes the admin's grants or a member's yeses as Songstress
  does: a change Songstress starts the entry again for ends every registration, and the test imports the entry again.
  From 0.1.18, `dismiss()` closes the question shown unanswered, as a person does, and `disable()` switches the
  extension off as the admin does (`onDisable` told, every registration ended, each held target showing nothing, a
  job run still waiting ended, each opened view closed).
- `songstress/manifest`, `songstress/prose`, `songstress/theme`: the validator and the manifest's types, the
  reader of its prose, a theme's colours.
- `songstress check`: the manifest as a server checks it, and a warning for each field or call newer than
  `engines.songstress` takes.
