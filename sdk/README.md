# songstress

The extension SDK of [Songstress](https://songstress.app), the self-hosted music server: what you write an extension against, check it with, test it with, run it on your own server with, and release it with.

```sh
npm create songstress-extension@latest
```

That starts a working extension, with this package installed. To add it to a project by hand: `npm install --save-dev songstress`. It needs Node 22.12 or later.

## What is in it

| Part | What it is |
|---|---|
| `songstress/server`, `songstress/client`, `songstress` | The API an extension's code is written against, as types, with a thin object that hands each call to Songstress. `server` is the entry that runs on the user's own server, `client` the one that runs inside an app; the bare name is what both have. `server` also carries the helpers a provider reaches its source with (`registerCatalog`, `fetchJson`, `KeptValue`, `bestMatch`, and addresses, text and bytes for a sandbox that has no `URL`, `atob` or zlib: SPEC.md, "Helpers") |
| `songstress/view` | The API of an in-app view's code (`views[].inApp`), in the worker beside the view's HTML: `update` changes an element by its id (text, class, hidden, value, a picture), `on` hears clicks, keys, input and the frame, `drawCanvas` draws on a `<canvas>`, `viewState` says where the view is, and `songstress` has the few calls a view makes |
| `songstress/manifest` | The types of the manifest, `songstress.json`, and its validator. It needs nothing but JavaScript, so it runs in a terminal, on a server and in a browser |
| `songstress/prose` | The reader of a manifest's prose (`about`, `howItWorks`): `parseProse`, `proseSpans` and `proseToMarkdown`, read the way every page reads them. It imports nothing else, so an app that draws an extension's page takes it alone |
| `songstress/ui` | The components a page, a panel or a status item is drawn with, written as JSX (`Stack`, `Text`, `Button`, `Switch`, `List` and the rest), their hooks (`useState`, `useEffect`, `useAsync` and the rest) and `confirmed`; and the reader every app reads an extension's declared interface with, for your own tests too: `readScreen`, `readPanel`, `readStatus` and `readAction` keep what Songstress draws of a tree and refuse one over `UI_CAPS`; the JSON readers they are built on (`objectOf`, `textOf` and the rest); and Songstress's icon set (`ICON_NAMES`, `isKnownIcon`), whose names an editor offers wherever an `icon` is typed. It exports all of `songstress/ui/reader` |
| `songstress/ui/reader` | The reader alone, as every app takes it: the readers and their caps, the named steps a tree says room and weight with (`SPACES`, `EMPHASES`), `withValue`, `spriteRuns`, and the protocol of a target mounted in client code (`readUpdate`, `controlValue`). It imports nothing else |
| `songstress/ui/jsx-runtime`, `songstress/ui/server/jsx-runtime` | What a `.tsx` file's JSX compiles to (`jsxImportSource` `songstress/ui`, or `songstress/ui/server` for server code, where a handler is an action); you never import them yourself. Each has a `jsx-dev-runtime` beside it |
| `songstress/testing` | A mock Songstress for your own tests, and `mount`, which holds a component as an app does and presses what it shows |
| `songstress/theme` | A theme's colours as the apps read them: `parseColor` reads any form a theme may write (hex, `rgb()`, `hsl()`) and `normalizeLook` puts a look in its one form, each colour `#rrggbb` or `#rrggbbaa`. It carries no schema, so an app imports it |
| `songstress/sandbox` | The types of the few globals the sandbox has, so the compiler refuses the ones it lacks |
| `songstress/sandbox/canvas` | The drawing types a `Canvas` draws with (TypeScript's library of a worker), for a project that draws one |
| [skill/](./skill/README.md) | An Agent Skill for coding agents: how to build, check, pack and release an extension, the rules `check` holds it to, and what to build for each idea. A Claude Code plugin as it is; `create-songstress-extension` puts it in every new extension |
| The `songstress` command | `check`, `build`, `pack` and `dev`: from a folder to an extension running on your server |
| [SPEC.md](./SPEC.md) | The specification: what an extension is, the manifest field by field, the hooks, the permissions, the API, versions. Start here |
| `schema/extension.v1.json` | The manifest's JSON Schema. Its address, `https://songstress.app/schema/extension/v1.json`, in a manifest's `$schema` makes an editor check the file as you type |
| `schema/theme.v1.json` | A theme file's JSON Schema, at `https://songstress.app/schema/theme/v1.json`: the looks of one theme, its colour tokens named (SPEC.md, section 12) |
| [corpus/](./corpus/README.md) | The manifests every reader of the format must agree on, with the answer for each: for whoever writes another one |

## An extension

An extension is a folder with a manifest, `songstress.json`, and whatever the manifest names. The manifest declares everything the extension adds and each permission it asks for; code gives each thing its behaviour.

```json
{
  "$schema": "https://songstress.app/schema/extension/v1.json",
  "manifestVersion": 1,
  "id": "acme.play-count",
  "name": "Play Count",
  "version": "0.1.0",
  "description": "Counts the songs each member plays.",
  "engines": { "songstress": "^0.1.0" },
  "entry": { "server": "dist/server.js" },
  "hooks": { "server": ["onScrobble"] },
  "permissions": {
    "listening.read": { "reason": "Hear what you play, to count it." },
    "storage": { "reason": "Keep your count." }
  }
}
```

```ts
// src/server.ts, built to dist/server.js
import { songstress } from 'songstress/server'

songstress.hooks.onScrobble(async (_song, play) => {
  const member = { userId: play.userId }
  const count = (await songstress.storage.get<number>('count', member)) ?? 0
  await songstress.storage.set('count', count + 1, member)
})
```

The code runs in a sandbox with the JavaScript language, timers, `console.log` and the `songstress` API, and nothing else: no `fetch` (the way out is `songstress.net.fetch`, to the hosts the manifest names), no Node, no DOM. Songstress starts an entry when something it declared is called for and may stop it when it is idle, so an entry registers everything at its top level and keeps what must last in `songstress.storage`. Outside Songstress there is no host, and every call throws a `SongstressError` with the code `no-host`.

Hold the compiler to the sandbox in `tsconfig.json`, and `fetch`, `process` and `document` stop compiling:

```json
{ "compilerOptions": { "lib": ["ES2023"], "types": ["songstress/sandbox"], "moduleResolution": "bundler" } }
```

## Draw it with components

A page, a panel or a status item is a tree of Songstress's own parts, which every app draws in its own look. Write it as JSX of `songstress/ui`'s components, with `"jsx": "react-jsx"` and `"jsxImportSource": "songstress/ui"` in `tsconfig.json`. In client code a component keeps state while the person has it open, and a handler is a function, called in the sandbox:

```tsx
// src/counter.tsx, imported by src/client.ts
import { songstress } from 'songstress/client'
import { Button, Stack, Text, useStored } from 'songstress/ui'

function Counter() {
  const [count, setCount] = useStored('count', 0)
  return (
    <Stack gap="medium">
      <Text style="title">{count}</Text>
      <Button title="Add one" icon="add" emphasis="primary" onPress={() => setCount((was) => was + 1)} />
    </Stack>
  )
}

songstress.ui.pages.register('counter', () => <Counter />)
```

On the server a component renders once and its handlers are actions (a server file starts with `/** @jsxImportSource songstress/ui/server */`, and the compiler refuses a function). `Canvas` draws pixels of the extension's own, in client code on the web and the desktop. SPEC.md, section 10, has all of it; `npm create songstress-extension -- --template components` starts one.

## The command

`songstress <command> [folder]`, the folder being the extension's own (where `songstress.json` is; `.` by default):

| Command | Does |
|---|---|
| `check` | Checks the manifest of each extension the folder holds, as a server does when it installs one, holds each of its themes to the rules the apps hold a look to (SPEC.md, section 12), and says what its release is called. `--profile listing` asks what the Marketplace asks on top: a licence, the repository, a category, an icon, screenshots. A folder holds one extension, or several, one folder each, each id once (SPEC.md, "A release"). Exits 1 when any fails: what a repository's CI runs |
| `build` | Builds each entry the manifest names under `dist/` from its source under `src/` (`dist/server.js` from `src/server.ts`, `.tsx`, `.mts`, `.js` or `.mjs`): one classic script with all it imports inside it, an IIFE bundled by rolldown. An entry with no such source is left as your own build wrote it. A build that fails writes nothing: the last good files stay. `import text from './lesson.md?raw'` is a file of the extension's own as its text, a string (SPEC.md, section 1, "One file") |
| `pack` | Builds, then writes the package's archive, `<id>-<version>.songstress` (`--out <file>` to name it): the manifest, every file it names and the documents at the folder's root (README, LICENSE, NOTICE, CHANGELOG and the like), nothing else, stored in a ZIP that is the same byte for byte wherever it is made (SPEC.md, section 3). What a release carries, what a server installs from a file. A package a server would refuse for its size (32 MiB, a file 16 MiB) is refused here, naming its largest files and what `?raw` brought into them |
| `dev` | Builds, packs and pushes it to your own server as a development install, switched on, granted what its manifest asks and seen by you alone; again whenever a file changes (one an entry imports with `?raw` too). Prints the extension's log as the server's host writes it, its client code's lines from each app among them (API 0.1.18). A build that fails or a package the server refuses is said, and the last good one keeps running |

`dev` signs in as an admin of the server: `--server <url>` (or `SONGSTRESS_SERVER`), http or https, with `--email <email>` (or `SONGSTRESS_EMAIL`) and the password in `SONGSTRESS_PASSWORD`, or `SONGSTRESS_TOKEN`, an admin's session.

```sh
SONGSTRESS_PASSWORD=… songstress dev --server http://music.local:8090 --email you@example.com
```

## Test it

`songstress/testing` puts a mock Songstress in place. It keeps what the entry registers and lets a test call it as Songstress does, answers the store, the secrets and the settings from memory, and hands the network to a function of yours. Given the manifest, it refuses what a real server refuses for the same reason: a call whose permission the manifest does not ask for, a request to a host it does not name, a hook it does not list.

```ts
import { createMockHost } from 'songstress/testing'
import { expect, it, vi } from 'vitest'
import manifest from '../songstress.json'

it('counts a play', async () => {
  const host = createMockHost({ manifest })
  vi.resetModules()
  await import('./server') // the entry registers as it loads

  await host.emit('onScrobble', { id: 's1', title: 'Blue in Green', artist: 'Miles Davis' }, { userId: 'ana', playedAt: '2026-01-01T20:00:00Z' })

  expect(host.calls.at(-1)).toEqual({ member: 'storage.set', args: ['count', 1, { userId: 'ana' }] })
  host.remove()
})
```

| On the mock host | What it does |
|---|---|
| `emit(hook, ...)` | Fires a hook: each listener is called and waited for |
| `run(command, input?, context?)` | Runs a command the entry registered, as a person picking it would: a press, unless `context.source` is `code` (a command code ran, which is none) |
| `provider(kind, id)`, `setPlay(id, on)` | The provider the entry registered. Given the manifest, each method is asked as the server asks it and refused in its words where it refuses (a source not declared, a method not offered, play the admin turned off, a scrobble for a member who said no); what it answers or throws comes back as it is |
| `mount(kind, id, context?)` | Mounts a page, a panel or a status item as an app does: `press`, `change` and `submit` what its tree names, `draw` a canvas, `rerender`, `unmount`, and read `tree` |
| `registered(member, id?)` | What the entry handed to any other registering member: `registered('jobs.register', 'sync')` |
| `calls`, `requests` | Every call the code made, and every request through `net.fetch` |
| `library`, `player`, `navigated` | What the code did in members' names (favourites, ratings, playlists, songs asked for), this device's player and queue, the pages `ui.navigate` opened |
| `files(userId?)`, `upload(command, files, options?)` | A part's files as the code kept them; an upload action carried out as an app does, then its command run with what was kept |
| `press()` | A person just pressed: for five seconds it covers one `player.playSongs` or `ui.navigate` and ten other asks that need a press, as an app's does (`run` counts as one) |
| `remove()` | Takes it away again |

`createMockHost` takes the `manifest`, the `settings` by key (a function answers for one member), a `fetch` that answers the network, `answers` for any other member by its full name (`'library.getSong'`), a `library` and a `player` that the reads, the writes and the player answer from, and `side: 'client'` for a client entry. It runs no sandbox: limits, deadlines and what a member granted are for a real server to show, with `songstress dev`.

## Check a manifest from code

```ts
import { parseManifest } from 'songstress/manifest'

const result = parseManifest(bytes, { profile: 'install' })
if (result.valid) {
  console.log(result.manifest.id)
} else {
  for (const issue of result.issues) console.log(issue.code, issue.pointer, issue.message)
}
```

- `parseManifest(input, options)` takes the file's bytes (preferred: only they can show a file that is not UTF-8) or its text. `validateManifest(value, options)` takes a value that is already parsed.
- `profile` is `install` (what a server takes from a link or a file) or `listing` (what the Marketplace asks on top). `apiVersion`, when given, is the extension API version of the host that is checking: a manifest whose `engines.songstress` leaves it out is refused.
- An issue is a stable `code`, a JSON Pointer, and a sentence. The codes and pointers are the contract; the sentences may be reworded.

## Release it, install it, list it

- **Release.** A release is a GitHub release that carries the package, `<id>-<version>.songstress`, as its one asset. A repository of one extension tags it with the manifest's version (`v1.2.0`); a repository of several keeps each in a folder of its own and tags `<id>@<version>`. The workflows `create-songstress-extension` writes do this from a pushed tag.
- **Install.** In Songstress, an admin opens Manage, then Extensions, chooses "Add extension", and gives it the repository's address or the `.songstress` file. Songstress shows what the extension asks for, and nothing runs until the admin has agreed.
- **List.** Submit the repository's link at <https://songstress.app/extensions/submit>. `songstress check --profile listing` says what a listing still needs, and a person reviews it before it is listed.

## Versions

This package's version is the version of the extension API (`API_VERSION`), which a manifest's `engines.songstress` is held against, by the server for the whole extension and by each app for its client code: `^0.1.0` runs on every 0.1 host. It is 0.x, and may still change between minor versions. [CHANGELOG.md](./CHANGELOG.md) says what moved in each version, and SPEC.md, section 14, has the rules.

Questions and problems: <https://github.com/pacholoamit/songstress-extensions/issues>.

## Licence

MIT, in [LICENSE](./LICENSE). The rest of the repository is GPL-3.0-only; this package is MIT so that anyone can build an extension against it. It takes code only from sources whose licence allows that, and none from a GPL or LGPL project.

## NOTICE

What this package took from elsewhere:

- **The regular expression for a semantic version** in `src/manifest/semver.ts` is the one suggested at <https://semver.org> (Semantic Versioning 2.0.0, by Tom Preston-Werner, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)), changed to hold each number to 15 digits.

- **The code points `TEXT_UNSAFE` refuses** follow a property of the Unicode Character Database, `Default_Ignorable_Code_Point` (DerivedCoreProperties.txt). The ranges are written out by hand in `src/manifest/unsafe.ts`; no file of the database is in this package.

Nothing else was copied. The design follows systems that came before, for their ideas and not their text: Visual Studio Code (contribution points declared in a manifest, commands, disposables, an engine range), Chrome extensions (permissions with host patterns), Figma plugins (a sandbox with nothing reachable unless granted), Raycast (an interface sent as a tree of the host's own components), Shopify's Remote DOM (the same tree on the web), foobar2000 and Spicetify (playback hooks), and the W3C web app manifest (images with their stated sizes).
