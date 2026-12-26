---
name: songstress-extensions
description: Build, test, package and publish extensions and themes for Songstress, the self-hosted music server, with the `songstress` SDK and `create-songstress-extension`. Use this whenever someone wants to make or change a Songstress extension of any kind (a lyrics, metadata, artwork, artist-info, search, links, scrobble or recommendation provider; a command, menu item, setting, page, panel, status item, sidebar entry, overlay, canvas or in-app view in the apps; something that follows the player or a member's likes, history or playlists; a hook on plays; a job, a route, a sign-in, an upload; a theme), works in a folder that holds a songstress.json, or asks about songstress dev, songstress check, songstress pack, .songstress files, the extension manifest, its permissions, or listing an extension in the Songstress Marketplace, even if they never say "SDK".
---

# Building Songstress extensions

An extension is a folder with a manifest, `songstress.json`, and whatever it names. **The manifest declares, code
attaches**: every command, setting, provider or page is listed in the manifest with the permission it needs, and
code gives it behaviour by id. Code runs in a sandbox, on the user's own server (`entry.server`) or inside one app
(`entry.client`). Prefer the server entry: it works for every app, phones included, and while no app is open.
Client code is for what follows one device's player live or draws where only an app can (an overlay, a canvas).

## Where the truth is

This skill is the workflow and the judgement. The format itself is versioned with the SDK, so read it from there
instead of from memory, and never from this file:

- **`node_modules/songstress/SPEC.md`**, installed with every extension: the manifest field by field (§4), what an
  extension contributes (§5), where each part works (§6: what a phone draws, which apps run client code), hooks
  (§7), permissions (§8), the API (§9), the declared interface (§10), providers (§11), themes (§12), every
  validation code (§13), versions (§14). Search it for the field or code at hand.
- **The API's types**, `node_modules/songstress/dist/types/`, and the starter's own parts (`src/plays.ts` and the
  rest) with their tests.
- **The docs**, written for agents too: the developer section is <https://songstress.app/docs/develop/>, with "Your
  first extension" (`…/develop/quickstart/`) walking a real run end to end. Its reference is generated from the SDK
  at <https://songstress.app/docs/develop/reference/songstress/>, one page per module (`…/reference/server/`,
  `client`, `prose`, `ui`, `view`, `manifest`, `testing`, `theme`, `sandbox`), and **every function there has a usage
  example under its signature**, compiled by the SDK's own tests: start from that example rather than guessing a
  call. "Examples by API" (`…/develop/examples/`) lists every call beside its example and the starter templates that
  make it; the guides (`…/develop/state/`, `components/`, `sidebar/`, `overlays/`, `canvas/`, `views/`,
  `status-and-context/`, `jobs-and-routes/`, `data/`, `testing/`) each carry a short example the docs' build
  compiles, and `…/develop/guidelines/` is
  what makes an extension feel like part of Songstress. Any page's Markdown is at
  `https://songstress.app/docs/<path>.md`, and <https://songstress.app/llms.txt> indexes them all.

[references/api.md](references/api.md) names everything the API has, one line each (what a manifest
contributes, the permissions, the hooks, the namespaces and the kit), with the SPEC section to read for each.

When the SPEC and anything else disagree, the SPEC of the installed version wins.

## The workflow

1. **Start from the starter**, never from an empty folder: it writes a manifest that passes, typed code with a
   test against a mock Songstress, the build and pack scripts, CI and release workflows.

   ```sh
   npm create songstress-extension@latest my-lyrics -- --yes --template provider --id acme.my-lyrics --name "My Lyrics" --category lyrics
   ```

   Every question has a flag (`--help` lists them), and `--yes` takes defaults for the rest: an agent has no
   terminal to answer at. `--template` picks the closest start: `server` (the default: hooks, a setting and a
   command on the server), `client` (code in each app: a hook and a web and desktop status item), `page` (a page of
   its own in the sidebar), `components` (a page drawn from components in JSX, with state, in each app),
   `overlay` (a box above the app, from components), `view` (your own HTML and CSS inside the app, its code in a
   worker), `provider` (a source of lyrics, from a service), `theme` (a look, with no code) or `full` (all of it, with a
   job and a route). Its code is parts, each a file with its test beside it (`src/plays.ts`, `src/plays.test.ts`;
   `.tsx` for one that draws components), loaded by an entry a side (`src/server.ts`, `src/client.ts`), and its
   manifest asks for the API version those parts need. Keep the shape, the scripts and the test setup, and replace
   the parts, their manifest entries and the README lines with what the user asked for; `check` then flags anything
   of the example left unused. Run in a repository that already holds several
   extensions, it adds one more. The publisher half of the id is the author's GitHub user or organisation: ask for
   it rather than invent one, because the id never changes once released.

2. **Declare before you code.** Decide what the extension contributes (the guide below, then
   [references/contributions.md](references/contributions.md) for the kind at hand), and put each piece in
   `songstress.json` with its permission and a reason a person will read. Then write the code that attaches to it.

3. **Write the code**, a module a feature beside the starter's (`src/<name>.ts`), imported by its entry
   (`src/server.ts` or `src/client.ts`). Register every handler and renderer at the top level of its module: an
   entry is started when something it declared is called for and may be stopped when idle, and an app may start
   client code again at any time, in the middle of a song too. So nothing lives in a variable of the module. On the
   server, keep what must last in `songstress.storage`. In client code that draws, a component reads what it shows
   each time it mounts (`usePlayer()`, `useStored()` or a stored store, `useSetting()`, `useAsync()`; "State" below
   says which store), and a hook it needs for a moment
   no state holds (a like) is listened to inside `useEffect` and disposed there
   ([references/components.md](references/components.md), "Following the player"). The mistake to avoid: hooks at the
   top level filling a variable a component reads. Code started again holds none of it, and shows nothing of what
   plays until such a hook fires again.

4. **Test against the mock host**: `npm test`. `createMockHost` from `songstress/testing` is given the manifest and
   refuses what a real server refuses: a call without its permission, a request to a host the manifest does not
   name, a hook it does not list, a page, job or route it does not declare. It calls what the code registered as
   Songstress does: `emit` a hook, `run` a command, `render('page' | 'panel' | 'status' | 'overlay', id)` (read
   with the reader every app uses, so the test sees what Songstress draws), `mount` one to `press` and `change` what
   it shows, `runJob`, `request` a route, and `provider`.
   What the code hands Songstress for later is kept for the test: `started` (each run `jobs.start` queued; a start
   with the input and the member of a run that waits or runs answers that run's id and queues none), `posts`
   (each message `ui.post` sent) and `surface()` (what it set on badges, context, status items and overlays). The lifecycle hooks and `onMessage` are emitted like any other hook.
   A setting saved in Settings is `host.setSetting(key, value, { userId? })`: client code's every
   `settings.onChange` listener hears what `get` answers then (never a secret), a server entry's hears a change of what `get` answers
   (a secret's too, a member's own with `userId`), and what reads it with `useSetting` has drawn it. While a
   `required` setting is empty the mock throws for what Songstress would not run, naming it: give it in
   `createMockHost({ settings })`.
   Write a test for each thing the extension does, and for client code that follows the player, one that starts it
   in the middle of a song: `createMockHost({ manifest, side: 'client', player: { queue: [song], index: 0, playing:
   true } })`, import the entry, mount, and expect what plays with no hook emitted. For what an extension does when
   it is not allowed, name the admin's grants (`granted: ['storage']`) and each member's yeses (`library: { yes: {
   member: [] } }`): the mock refuses as a server would (a call rejects; a register is unheard: it registers
   nothing, throws nothing, and `console.warn` says so once for the permission), and `songstress.host.permissions()` (0.1.17) answers `ask-admin` or `ask-member`, which the extension
   turns into words saying where to allow it, never an error. `host.setGranted(['jobs'])` grants one as the test
   goes; import the entry again (after `vi.resetModules()`), as Songstress starts it again, and the register lands.
   `host.disable()` (0.1.18) switches it off: `onDisable` told first, then every registration ends, each held
   target shows nothing, a job run still waiting ends and each opened view closes.
   What the mock leaves to the test:
   a `press` answers the action the app would carry out next, and carries out only a `play` or a `queue` (on
   `host.player`, with the hooks an app tells then, `onQueueChange` too: emit none by hand, nor after the code's own
   `playSongs`, `queue.add`, `next` or any other ask of the player, which tells them too), a `navigate`
   (`host.navigated`; one to a `catalog` page of a source the manifest does not declare throws), a `refresh` and a `confirm`'s yes; run an `invoke`'s command yourself,
   `host.run(action.command, action.input)` (told the page's app), and a pick's or an input's command after it with
   the `answer`; a server page that handed it back is rendered again once, when the last ends, as an app renders it:
   read the tree, no wait, no `rerender`; `host.dismiss()` (0.1.18) closes the question shown unanswered, as a person
   does, and the page is rendered once if a command ran before it. Mounted with a `client` leaving out `capabilities.redraws`, it is an app
   older than 0.1.17, rendered again only on a `refresh`. A `ui.refresh` renders every held target it names
   for the member it names, as the apps do. Its file store reads a PNG's size alone (a JPEG's or a WebP's `width`
   and `height` are left out, where a server measures each).

5. **Check**: `npm run typecheck`, then `npm run check` until it prints `ok`. Each finding is a code and a JSON
   pointer into the manifest (`PERMISSION_REQUIRED /permissions`); look the code up in SPEC.md §13 and fix the
   cause, never the message. A `warns` block names a field (`ENGINE_FIELD_NEWER`), a call in `src/`
   (`ENGINE_CALL_NEWER`) or a component, a hook or a node of vocabulary 3 (`ENGINE_UI_NEWER`) that hosts carry out
   only from a later API version than `engines.songstress` takes: raise the range to the one it says.
   `ENGINE_LIMIT_NEWER` is more of something (commands, images, bytes) than a host before 0.1.18 takes, which would
   refuse the install: ask for `^0.1.18`, or have less.
   `PLAYER_HOOKS_UNLISTED` is client code reading `usePlayer()` while `hooks.client` lists none of the hooks it
   follows the player by: list them, or it never moves. `REGISTER_UNASKED` is a register made as the entry loads for
   a permission `permissions` does not ask for: the server throws it and nothing of the server side loads; ask for
   the permission it names.
   A `notes` block is no fault. `COMMAND_ANY_MEMBER` in it is a button of the settings page that any member may run:
   add `"admin": true` when it is the admin's alone, `"admin": false` when it isn't.

6. **Try it on a real server** when the user has one: `SONGSTRESS_PASSWORD=… npm run dev -- --server <url> --email
   <admin's email>`. It pushes a development install only that admin sees, again on every save, and prints the
   extension's log, client code's lines from each app among them (API 0.1.18: `ios warn: …`). Ask for the address and
   the account; never guess them, never print or store the password.

7. **Pack**: `npm run package` writes `<id>-<version>.songstress`, the one file a server installs and a release
   carries. It holds `songstress.json`, every file the manifest names (the entries, the images, the assets, the
   theme files, the views) and the documents at the root (README, LICENSE, CHANGELOG), nothing else; and code
   cannot read a file of its package anyway. Data the code needs (a JSON table) is imported into its bundle
   (`import pets from './pets.json'`), a file's own text with `?raw` (`import source from './example.tsx?raw'`, from
   0.1.17: code that shows code shows the file that runs, never a copy typed twice), and a picture is an asset. A
   `?raw` file is the extension's own (in its folder, or a dependency's) and UTF-8, any kind, the same string in a
   Vitest test; each entry that imports it carries it, so import a large one in the server entry alone and hand the
   page what it shows through a command. `pack` names the largest `?raw` files when a package is too large.

8. **Release and list**: [references/publish.md](references/publish.md).

Before saying an extension is done, run `npm run typecheck && npm test && npm run check && npm run package` and
report what each said and the package's file name. Do not claim a listing is ready until
`npm run check -- --profile listing` passes.

## State: which to reach for

Pick the narrowest level that holds the state, and never carry state in a message:

1. **One component's**: `useState` / `useReducer`. Gone when the component unmounts.
2. **Shared by the components of a surface (or of every surface the client entry draws), not kept**:
   `createStore(initial, actions?)` at module level, read with `useStore(store, selector)`.
3. **The member's, kept, and the same everywhere** (every surface of the extension, the member's other apps, a write
   by the server code): `useStored(key, initial)` for one value; `createStoredStore(key, initial, actions?, options?)`
   for an object of several fields. Live from API 0.1.16 (`"songstress": "^0.1.16"`, permission `storage`).

The recipe for a page and an overlay that share the member's choice: one stored store at module level, read by both.
No provider, no subscribe, no message.

```tsx
import { songstress } from 'songstress/client'
import { Button, Text, createStoredStore, useStore } from 'songstress/ui'

const prefs = createStoredStore('prefs', { pet: 'prince', shown: true })

function Chooser() {
  const pet = useStore(prefs, (state) => state.pet)
  return <Button title={`With you: ${pet}. Choose Reyna`} onPress={() => prefs.setState({ pet: 'reyna' })} />
}

function Pet() {
  return <Text>{useStore(prefs, (state) => state.pet)}</Text>
}

songstress.ui.pages.register('pets', () => <Chooser />)
songstress.ui.overlays.register('pet', () => <Pet />)
```

- The server code reads and writes the same plain JSON: `songstress.storage.get('prefs', { userId })` and
  `songstress.storage.set('prefs', { pet: 'reyna', shown: true }, { userId })`; every open surface follows the write.
  A server-rendered page that changes the choice (a command) only writes it: the overlay follows by itself.
- `useHydrated(store)` (or `useStored`'s third value) says the first read answered; the first state never overwrites
  what is kept, and a write made while it loads wins.
- `version` and `migrate` reshape a value kept in an older shape once; the version is the value's own field
  `$version`, written with it; the server keeps it when server code writes the key without it.
- A change is data: the store sends the JSON Merge Patch (RFC 7396) of what changed, an updater runs once, and the
  server merges it. Two writers of different fields both land; the same field goes to the later write; a field set
  to `null` is removed; a change whose answer was lost is sent again as it was, with its id, and a server of 0.1.18
  keeps it once (a later choice made elsewhere stays). Nothing depends on timing. An exact count
  (two devices adding 1 at once) belongs in a server command: `storage.read(key, { userId })`, then
  `storage.set(key, value, { userId, ifRevision })`, again while `written` is false. Server code changes one field
  with `storage.patch(key, { field }, { userId })`.
- Stored state works offline with nothing written for it: the app keeps a copy of each key on the device, shows it at
  once, applies a change at once and sends it when the server is back (answers say `confirmed: false` meanwhile). A
  change made while away lands in the server's order when it is sent: on the same field it wins over writes made
  while it waited. A waiting change the server's call refuses (a value over its caps), or one sent 30 days ago and
  never answered, is dropped and said in the log; one the server only puts off (calls a minute, switched off) waits,
  and a change not sent yet never ages. `storage.keys` needs the server: offline it fails. A sign-out keeps a member's
  copies and waiting changes while the device keeps their sign-in; removing it (or a sixth member's sign-in pushing
  the oldest of five out) removes them.
- To show that a change waits, one line: `useConfirmed(store)` is false while a stored store shows changes the
  server does not have yet, true once it has them (0.1.18); `store.persist.hasConfirmed()` says the same outside a
  component, `store.persist.onConfirm(listener)` hears it turn true, once each time. Ignore it and nothing changes.
  `useStored` has none of these: use a `createStoredStore` for a value you show as waiting.
- Test it with `host.setStored(key, value)` (a change made elsewhere: every mounted surface follows) and
  `host.reconnect()`; `await host.offline()` plays an app that cannot reach the server until `host.reconnect()`,
  which sends what waited, in order (0.1.18); meanwhile every other call the apps send to the server fails
  (`failed`, "the server did not answer") and `onConnectionChange` hears `false`, then `true`. A `press` resolves
  once what it set off has shown.

**Anti-pattern: posting a message to carry state.** Do not keep a choice, a count or a setting in sync with
`ui.post` and `hooks.onMessage`: a message reaches only apps that are open and running the code at that moment,
nothing replays it, and the surface that missed it shows the old state (a pet that stays Prince after the member
chose Reyna). A message is a best-effort signal that something happened; the state goes in `useStored` or a stored
store.

## Rules that trip people

`songstress check` catches most of these, but knowing them first saves the round trip.

- **The id** is `publisher.name`, lowercase letters, digits and single hyphens. A publisher named like a part of
  the API (`player`, `storage`, `hooks`…) is refused, and `songstress.*` is Songstress's own: a server installs it
  from the official list alone (`ID_RESERVED`). The `name` people see may be any name of 1 to 50 characters: no
  rule refuses one for what it says.
- **`engines.songstress`** is the range of API versions it runs on, `^0.1.0` style, never `*`. Using something
  that came with a later version (the SPEC says "came with API 0.1.x") means raising the floor to it; `check` warns
  of each such field and call. The server holds to the range, and from 0.1.18 so does each app: one it leaves out is
  not handed the client entry, and says what needs an update. Routes, jobs, `onFavorite`, `onPlaylistChange`,
  `onLibraryChange`, `onScanComplete` and reading playlists are carried out from 0.1.11.
- **Icons** are names from Songstress's icon set, `ICON_NAMES` in `songstress/ui` (an editor offers them wherever
  an `icon` is typed). Any other name is drawn as the extension's mark.
- **Declared and used, both ways.** A contribution without its permission or its entry is an error
  (`PERMISSION_REQUIRED`, `ENTRY_REQUIRED`), and so is a permission or an entry nothing uses (`PERMISSION_UNUSED`,
  `ENTRY_UNUSED`). Ask for the least.
- **Network**: there is no `fetch`, and the server has no `URL`; use `songstress.net.fetch`, or the helpers
  `songstress/server` builds on it (`fetchJson`, `queryString`, `parseUrl`: contributions.md, Providers). Name every
  public host under `network.hosts` (a host, or `*.yourdomain.com`; never a scheme, a path, an address or a bare
  `*`). For a server each person runs at an address of their own, leave `hosts` out (from 0.1.17): the admin names it
  when granting, by its name too, never its address. The user's own network is `network.local`, server code only; from 0.1.17 a `play` or `download` address, a
  cover or a page's picture may be on one of its targets too, over http or https: Songstress fetches it and no app
  learns the address, so never write that address in your own text or in a failure's message a member reads.
- **Use the SDK's helpers, never your own copies.** Everything the official extensions use is public in
  `songstress/server`, so a third party needs nothing else: `registerCatalog` (a catalogue source's search, its
  track, album, artist and playlist lookups and its link resolving, registered under one id in one call),
  `fetchJson`, `fetchText`, `fetchResponse`, `nullIfMissing` and `findInAnswer` (requests tried once more after a
  network failure or a 5xx, with failures Songstress understands), `KeptValue` (a token kept until it
  runs out), `matchScore` and `bestMatch` (the one result of many that is the song asked for), `foldText`,
  `htmlToText`, `parseUrl`, `resolveUrl`, `urlParam`, `queryString`, `base64Bytes`, `utf8Text` and `gunzip`. Import
  them from `songstress/server`; a private helper that does the same is a finding in review. A failure the helpers
  raise names the host and a reason, never the address, its query or a secret: keep your own the same.
- **The sandbox** has ECMAScript 2023, timers and `console.log`, and nothing else: no DOM, no Node, no `eval` or
  WebAssembly, and on the server no `URL`, `TextEncoder`, `crypto` or `Intl`. Bundle what you need;
  `songstress build` makes the one script an entry must be. Only JSON crosses to and from Songstress. A server call
  has 64 MiB and the time of what it answers: a hook 30 seconds, what a person waits for (a command, a render, a
  route, a sign-in) 15, a provider 10 to 25 by its kind, a job's run 28, the code's load 10. Code out of memory, or
  still running when its time is up, has crashed: the third time in five minutes the extension is stopped for
  everyone until an admin starts it again, so give a loop over someone's input an end. In an app, a hook
  takes 64 listeners, 1,024 of the app's calls may wait for the code's answer, and the code sends at most 500
  messages and 8 MiB of text a second: past any, the app stops it, and holds it back for a while the third time. Client code's `net.fetch` holds two of the eight
  requests its server sends at once. A cap on how many run at once never fails a call: one past it waits its turn
  within its deadline (API 0.1.17), so `Promise.all` of many lists is fine. Every limit:
  songstress.app/docs/develop/api/#limits.
- **Variables don't last on the server.** Two instances may run the server entry at once, each with its own
  variables, and all of them go when the extension starts again. After an update, a call under way finishes in the
  old code beside the new, on one store: a new shape of a stored value still reads the old one. Keep state in `songstress.storage`: 10,000 keys and
  8 MiB for the extension, 256 KiB a value, and 1,000 keys and 1 MiB in a member's part from client code
  (`limit-exceeded` past any). One key that holds a list or a map, never a key a song.
- **A listener that throws has heard the event.** It is not told again. Keep what a service did not take in
  `storage` and send it with the next event.
- **Observe and add, never replace.** Hooks tell what happened and cannot refuse or delay it. A provider answers
  beside Songstress's own sources, switched off or last until the admin orders them.
- **Where each part shows** (SPEC §6). A phone draws what the server renders (pages, panels). Its player is
  Songstress's own, whatever is installed: no status item, no `now-playing` panel and no overlay, by design; a phone
  build from a store runs no client code. So a feature people should have everywhere is a server page, or a server
  panel on Home or on an album's, an artist's or a playlist's page; a status item and a `now-playing` panel are for
  the web and the desktop, and client code adds what follows one device live: an overlay, a canvas. A renderer reads
  `client.capabilities` in its context to draw for the app at hand.
- **A command's page shows what it changed.** A page, a panel, a status item or an overlay the server entry renders
  is drawn again once a command run from it ends (API 0.1.17), unless it answered a `navigate`; a text field's
  letters and a slider's moves draw nothing more. So a command needs no `refresh` and no `ui.refresh` for its own
  change: answer what it should say (a `toast`), or nothing. A notice's button is not the page's: the command it
  runs calls `ui.refresh` for what it changed. An app older than 0.1.17 draws it only on a `refresh` and leaves out
  `client.capabilities.redraws`: one line serves it, `if (!context.client?.capabilities.redraws) await
  songstress.ui.refresh({ page: 'recent' }, { userId: context.userId })`.
- **Redraws are paced.** `songstress.ui.refresh(target)` from the server entry draws a page, a panel, a status item
  or an overlay again once a second at most (an ask inside it is drawn once when it ends, never lost),
  on every app the member has open; it is for a change that comes from elsewhere (a job, a hook, another member).
  From client code at once, an ask made while that render is on its way drawn once more when it answers. What
  must change at once is a mounted component of client code, whose own state redraws it; it needs no refresh.
- **Two profiles.** `check` holds the manifest to what a server installs. `--profile listing` adds what the
  Marketplace asks on top: `about`, `license`, `repository` (a GitHub address), one category, a 512 by 512 PNG `icon`
  and one to ten screenshots with their real sizes.
- **The extension's page** (songstress.app/extensions/<id>, and the same page in the apps) is drawn from the
  manifest: `about` (its Description, required to list: one to 16 blocks), `useCases` (one to eight lines of up to
  240 characters), `howItWorks` (what it asks its service, keeps and changes: one to 32 blocks), the https addresses
  `homepage`, `demo` and `support`, and an optional `banner` (16:9, 1280 by 720 to 3840 by 2160, PNG, JPEG or WebP;
  without one the first wide screenshot is the card). Each block is ONE line of prose: a paragraph, a heading
  (`## `, `### `) or a list item (`- `), with `**bold**`, `*emphasis*`, `` `code` `` and https links inside; nothing
  else is drawn, and a line break is refused (`TEXT_UNSAFE`). `songstress/prose` (`parseProse`, `proseToMarkdown`)
  shows exactly how it reads. Write it from what the code really does, the way the official 18 do: what it adds,
  what it needs from an admin, what it never does. `about`, `useCases`, `howItWorks`, `homepage`, `demo` and
  `support` came with API 0.1.9: raise `engines.songstress` to `^0.1.9` when you use them.
- **No made-up pictures or facts.** Icons and screenshots are real captures the author provides; leave them out and
  let `check --profile listing` list them as missing.
- **The log is read by the server's admins**, and every member's app writes to it. Never log a token or a secret
  setting (credentials belong in `songstress.secrets`), nor what a member plays, types or keeps. It takes 120 lines a
  minute from one member's apps: log what happened, not each step of a loop.

## What to build: a guide

| The user wants | It is | Read |
|---|---|---|
| Lyrics, artwork, artist bios, metadata, search results, link resolving, recommendations from a service | a **provider** (`contributes.providers.<kind>`) | contributions.md, Providers; SPEC §11 |
| Plays sent somewhere (Last.fm-like) | a `scrobble` provider, or `onScrobble` | contributions.md, Providers; SPEC §7, §11 |
| Something reacting to plays, likes or library changes | **hooks** | contributions.md, Hooks; SPEC §7 |
| A button, menu item, setting, page, panel or status item | the **declared interface** | contributions.md, Interface; SPEC §5, §10 |
| A page with state, controls, lists, pixels of its own | **components** in JSX (`--template components`) | components.md; SPEC §10, Components |
| A sidebar entry with a badge, a box above the app, context keys, a status set from code, its own HTML inside the app | **surfaces** (`--template overlay`, `--template view`) | [surfaces.md](references/surfaces.md); SPEC §10, Surfaces and Views |
| Something that reacts to the music as it plays: a pet, a visualiser, a line about the song | a **component of client code** reading `usePlayer()` (an overlay, a panel, a page), with a server page or panel for the phones | components.md, Following the player; surfaces.md |
| Changing a member's favourites or playlists, reading their history or top lists, asking the player, the app's events, files and uploads, asking for songs, signing a webhook | **data and the app** (`--template full`'s notes) | [data.md](references/data.md); SPEC §7, §8, §9 |
| Work on a schedule, an HTTP endpoint, a sign-in to a service | **jobs**, **routes**, **signIn** | contributions.md; SPEC §5, §9 |
| New colours for the apps | a **theme** (`--template theme`) | contributions.md, Themes; SPEC §12 |

Several pieces can live in one extension; one extension per service or idea keeps permissions small.
