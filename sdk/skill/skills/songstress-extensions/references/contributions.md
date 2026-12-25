# Choosing what an extension contributes

A decision guide, one section per kind. It says which part fits, what it needs, and what goes wrong; the fields and
their limits are in `node_modules/songstress/SPEC.md` at the section named, and the API's types in the generated
reference, <https://songstress.app/docs/develop/reference/songstress/> (`…/reference/testing/` for the mock host).

## Contents

- [Providers](#providers): lyrics, artwork, metadata, artist info, search, lookup, links, scrobble, recommend
- [Hooks](#hooks): reacting to plays, likes and library changes
- [Interface](#interface): commands, menus, settings, pages, panels, status items, views (drawn from components:
  [components.md](components.md))
- [Jobs, routes and sign-in](#jobs-routes-and-sign-in)
- [Themes](#themes)
- [Server or client entry](#server-or-client-entry)

## Providers

SPEC §11. A provider answers **beside** Songstress's own sources, for every app. Declare it under
`contributes.providers.<kind>` with an `id` (and an optional `name`), register it in the server entry under the
same id with `songstress.providers.<kind>.register(id, provider)`, and ask for `providers`. Reaching a service needs
`network` with that service's hosts as well.

- **Pick the kind by what the user sees**: lines of a song's lyrics (`lyrics`), an artist's photo or an album's cover
  (`artwork`), an artist's biography or the artists like them (`artistInfo`), a discography or a track's missing
  facts (`metadata`), results in search (`search`), opening an item by its id (`lookup`), reading pasted links
  (`links`), sending plays somewhere (`scrobble`), radio and mixes (`recommend`).
- **Some kinds say more in the manifest** (`types` for search and lookup, `supports` for metadata, artwork and
  artist info, `patterns` for links, `modes` for recommend): the SPEC's table lists them. A source whose ids are a
  catalogue Songstress already reads (MusicBrainz, Spotify, Deezer…) names it as its `group`.
- **Reach the service with the helpers `songstress/server` exports**, not bare `songstress.net.fetch` (the server's
  sandbox has no `URL`, `atob`, `TextDecoder` or zlib; each helper has an example in the API reference,
  https://songstress.app/docs/develop/reference/server/):
  - `fetchJson` / `fetchText`: one retry when the service doesn't answer or fails, a 429 thrown as `rate-limited`
    with its wait, no answer as `unavailable`, any other non-2xx as an `HttpStatusError` (read its `status`);
    `nullIfMissing(() => fetchJson(…))` makes a lookup's 404 its `null`; `fetchResponse` hands back any status but a
    429 or a 5xx; `findInAnswer` finds a token in a script past the host's 2.5 MiB.
  - `queryString`, `parseUrl`, `urlParam`, `resolveUrl` for addresses; `htmlToText`, `unescapeHtml` for scraped pages.
  - `bestMatch(song, results, read)` keeps the one result that is the song asked for (title, artist, length, or the
    same ISRC; `matchScore` of 65 at least), so a namesake is never answered.
  - `KeptValue` keeps a token until it runs out, in memory and in storage (with the `storage` permission).
  - `registerCatalog(id, { search, track, album, …, resolve })` registers a catalogue's `search`, `lookup` and
    `links` in one call.
  - `base64Bytes`, `base64Text`, `utf8Text`, `gunzip` for bytes.

  ```ts
  import { bestMatch, fetchJson, queryString, songstress } from 'songstress/server'

  interface Hit { title: string; artist: string; seconds: number; text: string }

  songstress.providers.lyrics.register('my-source', {
    async find(song) {
      const hits = await fetchJson<Hit[]>(`https://api.example.com/search?${queryString({ q: `${song.artist} ${song.title}` })}`)
      const hit = bestMatch(song, hits, (one) => ({ title: one.title, artist: one.artist, durationS: one.seconds }))
      if (!hit) return { status: 'none' }
      return { status: 'found', synced: false, lines: hit.text.split('\n').map((text) => ({ text })) }
    },
  })
  ```
- **A shelf's card opens Songstress's own page** (from 0.1.18), with Add to Library, the artist and Follow: give a
  card of a page or a panel `{ type: 'navigate', to: { catalog: 'album', source, id } }` (`'artist'`, `'playlist'`),
  where `source` is an id of your own `contributes.providers.lookup` whose `types` hold that kind and `id` what its
  lookup is handed. Never draw an album's page of your own for it. A tap that names another source is left out (the
  mock host throws), and an older app does nothing on the tap: ask for `^0.1.18`.
- **Nothing found is an empty list or `null`, not an error.** Throw a `ProviderFailure` (`rate-limited`,
  `sign-in-required`, `not-configured`, `unavailable`) only when Songstress can act on it; anything else thrown
  reads as broken for now.
- **A service that asks a client to say who it is** gets the extension's own `User-Agent` header, sent as written
  (SPEC §9, "The network is the host's"). For **lyrics**, SPEC §11's two Lyrics bullets say how lines are shown
  (order, pauses, limits) and when the server asks and keeps them: never while a song plays.
- **A `scrobble` provider** is handed members' plays, so it needs `listening.read` too, which each member grants
  for themselves.
- **`play` and `download`** fetch audio: switched off until the admin turns each on. Build one only when the user
  asks for exactly that. A download is kept only in a format the admin allows (FLAC and ALAC from the start; AAC,
  which Opus goes by too, and MP3 once they do), so name each quality's format in its `title` (`AAC 320 kbps`).
  An address where the service converts the song while it sends it will do: from 0.1.18 the length its file leaves out
  is filled in as it lands.
- Test each method with the mock host, a `fetch` stand-in answering as the service would (its failures too), and
  the provider as registered (the names are in `node_modules/songstress/dist/types/testing/host.d.ts`):

  ```ts
  const host = createMockHost({ manifest, fetch: (url) => ({ status: 200, body: JSON.stringify(answerFor(url)) }) })
  await import('./server') // the entry registers as it loads: vi.resetModules() before each test
  const result = await host.provider('lyrics', 'my-source').find(song, {})
  expect(host.requests[0]?.url).toBe('https://api.example.com/…')
  ```

  Given the manifest, `host.provider` asks as the server asks (0.1.18): a source it does not declare, a method its
  declaration does not offer, a `play` after `host.setPlay(id, false)` and a scrobble for a member who said no to
  `listening.read` are refused in the server's words. What the source throws comes back as thrown; on a server a
  `ProviderFailure` keeps its code and anything else counts as `broken`.

## Hooks

SPEC §7. A hook says what happened: a play started (`onPlay`, live, may be missed), a play counted (`onScrobble`,
reliable, arrives later for offline plays), a like or a rating, a playlist or library change, a scan done, a song
acquired or not found, a member or a Jam that changed, and the extension's own lifecycle (`onInstall`, `onUpdate`,
`onEnable`, `onDisable`, `onUninstall`: no permission). List each hook the entry listens to under `hooks.server` (or
`hooks.client`) and ask for the permission the SPEC's §8 table names: `listening.read` for a member's plays, likes and
ratings, granted by each member; `library.read` for the library's changes and acquisitions; `users.read` for the
members and Jams. Every server hook but `onPlay` and `onScrobble` is carried out from API 0.1.11:
`"songstress": "^0.1.11"`.

- Count and record from `onScrobble`, not `onPlay`.
- Every server hook but `onPlay`, `onDisable` and `onUninstall` is told at least once, so take an event you already
  saw as done; `onPlaylistChange` and `onLibraryChange` say `overflow` when changes were lost: read again.
- An extension hears its events one at a time, in order: a listener may read what it keeps, await, and write it
  again without losing an event.
- `onDisable` and `onUninstall` get ten seconds before the code stops; after `onUninstall` the store goes too.
- To signal the extension's own interface that background work did something, the server entry calls
  `ui.post(message, { userId })` and the client entry listens with `hooks.onMessage` (list it under
  `hooks.client`): JSON, 64 KiB, 300 a minute, heard only by apps that are open and running the code then. It is
  a signal, never state: what a surface shows goes in the member's store (`storage.set(key, value, { userId })`),
  which `useStored` and a stored store follow by themselves (0.1.16).
- Hooks cannot refuse, delay or change anything: they observe.
- Client hooks follow one device's player while its app is open; what must not be missed belongs in a server hook.

## Interface

SPEC §5 and §10. The apps draw interface **from the manifest and from trees of Songstress's own components**; an
extension never paints over Songstress.

- **A button that does something**: a `command` (its code registered with `songstress.commands.register`) placed
  in a `menu` location. Its outcome can be a toast, opening a page, and the like (SPEC §10, Actions). Any member who
  has the extension may run it, whatever its button's `when` says (that only hides). Mark one that is the admin's
  alone, a "Test the connection" or a "Clear the cache", with `"admin": true` (API 0.1.18: ask for `^0.1.18`):
  Songstress refuses it to anyone else before the handler hears of it. In a test, `createMockHost({ admins: ['ana'] })`
  says who is one.
- **A button under its settings**: a command in `menus["settings/actions"]`. An admin has every one in Manage. With
  `^0.1.18` each member has those not marked `admin` too, on their own page of the extension, under what they set for
  themselves ("Check my account" under their token); with a range that takes an older API, no member sees any.
- **Something the user configures**: a `setting`. Songstress draws and keeps it; code reads it with
  `songstress.settings.get`. Pick the `scope`: `server` (the admin sets it), `user` (each member's own) or `device` (one
  device's, client code only). A secret setting is never logged. It holds 48 KB, and a text with no `maxLength` 64 KB as
  JSON. Mark `required` only what nothing works without: while it is empty Songstress runs nothing of the extension for
  whoever lacks it (API 0.1.18; everyone, the member, or that device, by its scope), and every app says which setting to
  fill in, with the way there. An event passes by, a job waits, a source is not asked; the buttons of
  `settings/actions`, the sign-in and the lifecycle hooks run. It starts by itself once saved. A setting one feature
  needs stays optional, and that feature says so. What was saved counts while the new version's setting still takes it:
  drop an option or narrow a bound, and it reads as the default (kept, should a later version take it again); a number
  made a `string` reads as its text. What is made a `secret` is sealed by the update itself.
- **A screen of its own**: a `page` (a tree its entry renders, shown in every app when the server renders it).
  A `panel` sits in a place Songstress gives; a `status` item is a small live label. Write the tree in JSX of
  `songstress/ui`'s components; in client code they keep state and take functions as handlers
  ([components.md](components.md)).
- **An HTML page of its own**: a `view`, opened in the browser apart from the app, with no `songstress` API; with
  `inApp` (API 0.1.13), drawn inside the web app in Chromium on a computer and the Windows desktop, its code in a worker
  ([surfaces.md](surfaces.md)). A phone build from a store opens no view (SPEC §6): offer a page for what must work
  everywhere.
- **Drawn again**: an app draws a page, a panel, a status item or an overlay when it shows, on a `refresh` action,
  once a command run from one the server entry renders ends (unless it answered a `navigate`; API 0.1.17), and
  on `songstress.ui.refresh(target)` (the server entry names the member, `{ userId }`), once a second at
  most a target: an ask inside it is drawn once when it ends. A server status item that follows plays is
  refreshed from a hook; what must move at once is a mounted component of client code ([components.md](components.md)).
- Conditions (`when`) show a menu item or a part of a page only when they hold (SPEC §10, Conditions).
- **What the apps draw** of a tree is what `songstress/ui`'s readers keep of it (`readScreen`, `readPanel`,
  `readStatus`, `readAction`): a component an app does not know shows as "needs a newer app", a tree over
  `UI_CAPS` (1,500 nodes, 200 rows an answer, and the rest) is not drawn. The mock host's `render` reads through
  them, so a test that renders a page sees what every app draws. Icons are `ICON_NAMES`, from the same entry.
- The starter's `--template page` is a page in the sidebar, `--template client` a status item from code in the web
  and desktop apps, `components` a page with state, `overlay` a box above the app, and `view` an in-app view.

## Jobs, routes and sign-in

SPEC §5 and §9.

- **Work on a schedule or in the background**: a `job` with an optional `every` (`15m`, `6h`, `1d`) or `at`
  (`03:00`, the server's clock; never both), shown in Activity while it runs. Needs `jobs`. A run is a slice of
  28 seconds: keep your place in `storage` and call `run.again()` to go on; `jobs.start(id, input, { after, userId })`
  queues one later or for a member (SPEC §9, Jobs). A start with the same input, for the same member, as a run that
  waits or runs is that run (its id is the answer); any other is its own run, 500 waiting at most
  (`limit-exceeded`), and from 0.1.18 only: an older server drops the second. The job's own schedule goes by its own
  runs, never by those. Test it with the mock host's `runJob(id, { input, userId })`, which runs the first waiting run
  that is what you name and hands back each progress and whether it asked to go on; what the code queued with
  `jobs.start` is in the mock host's `started`.
- **An HTTP endpoint for signed-in callers**: a `route` under the extension's own prefix, JSON in and out, the
  member named by `request.userId`. Needs `routes`. Test it with `request(id, { params, query, body, userId })`,
  which answers what Songstress passes on (a redirect is refused).
- Hosts run jobs and serve routes from API 0.1.11: ask for `"songstress": "^0.1.11"` to use either, or `at`,
  `after`, `userId` or `run.again`. The starter's `--template full` has one of each.
- **Signing the server in to a service** (OAuth and the like): one `signIn`, started by a person in Songstress; the
  server entry registers its handler (SPEC §9, Signing in). The tokens it gets are the extension's own secrets, so
  it needs `secrets`. Check which API version its `scope` options came with before using them.

## Themes

SPEC §12. `npm create songstress-extension@latest -- --template theme` (or `--theme`) starts one. A theme is data: colours for the apps'
tokens, a dark look, a light look or both, in the manifest or in a theme file. It needs no entry and no permission,
so there is nothing to build or test; `npm run check` and `npm run package` are the whole loop. Write colours for
the tokens the SPEC lists and keep text readable against its background in each look. Some things keep
Songstress's own look whatever the theme (the logo and icon, Songstress Red, Wrapped and its share cards, public
pages): the SPEC's "What no theme reaches" lists them, so do not promise to restyle them.

## Server or client entry

SPEC §1 and §6. Use **`entry.server`** unless the extension must follow one device's player live or react at once
in that app: server code reaches every app, phones included, and runs while no app is open. Client code runs in one
app's sandbox while it is open, phone store builds leave it out, it is stopped in
the background, and the app may start it again at any time: it reads what it shows each time it starts
([components.md](components.md), "Following the player"). An entry is one bundled script; `songstress build` makes it
from `src/server.ts` or `src/client.ts`.

Many extensions use both. The server entry renders what every app shows (a page, a panel), since a store's phone
build runs no client code and no phone draws an overlay or a status item; client code adds what follows this device
live (an overlay, a canvas, a component reading `usePlayer()`). The two share the member's store: what the server
keeps with `{ userId }` is what that member's client code reads, and `useStored` and a stored store follow each write
by themselves (0.1.16): no message needed.
