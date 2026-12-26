# Songstress extensions: the specification

Manifest version 1 · extension API 0.1.18

This document says what a Songstress extension is, what its manifest holds, what its code may do and where each part of it works. It is written for people who build extensions. Three things in this package say the same in a form a program reads, and they win where this text and they differ:

- `schema/extension.v1.json`, the manifest's JSON Schema;
- the validator (`songstress/manifest`) with its corpus of manifests (`corpus/`), and the reader of a theme's colours (`songstress/theme`) with theirs (`corpus/colors.json`);
- the API's types (`songstress`, `songstress/server`, `songstress/client`).

The specification is ahead of the hosts that run it. It is version 0.x: it may still change between minor versions (section 14).

## Contents

1. [What an extension is](#1-what-an-extension-is)
2. [A complete example](#2-a-complete-example)
3. [The package](#3-the-package)
4. [The manifest](#4-the-manifest)
5. [What an extension contributes](#5-what-an-extension-contributes)
6. [Where each part works](#6-where-each-part-works)
7. [Hooks](#7-hooks)
8. [Permissions](#8-permissions)
9. [The API](#9-the-api)
10. [Declared interface](#10-declared-interface)
11. [Providers](#11-providers)
12. [Themes](#12-themes)
13. [Validation](#13-validation)
14. [Versions and stability](#14-versions-and-stability)
15. [Not in this version](#15-not-in-this-version)
16. [Notes: what this follows](#16-notes-what-this-follows)

## 1. What an extension is

An extension is a package: a folder with a manifest, `songstress.json`, at its root, and beside it whatever the manifest names. A theme is a manifest, its colours written in it or in a theme file beside it. A scrobbler is a manifest and one JavaScript file.

Six ideas hold the rest together.

**The manifest declares, code attaches.** Everything an extension adds to Songstress is listed in the manifest: its commands, menu items, settings, pages, providers and the rest. Code gives each of them its behaviour, by id. So an app can show an extension's menus and settings, and a listing can say what the extension does, without running a line of it.

**Two entries, both optional.** An extension's code is one JavaScript bundle for each side it runs on.

| Entry | Runs | Good for |
|---|---|---|
| `entry.server` | On the user's own server, in a sandbox, for every member and every app | Anything that must work for a phone, or while no app is open: hearing plays, providers, jobs, routes, pages every app can draw |
| `entry.client` | Inside one app, in a sandbox, while that app is open | Following this device's player live, and interface that reacts at once |

An app may not run client code at all (section 6). What must work everywhere belongs in the server entry.

**Code is started when it is needed.** There is no "on start-up". Songstress starts an entry when something it declared is called for: a hook it listens to fires, one of its commands is run, a provider is asked, a page or a panel is drawn, a job is due, a route is called. It may stop the entry again when it is idle. So an entry registers everything at its top level each time it starts, and keeps what must last in `songstress.storage`, never in a variable.

**Hooks observe.** A hook tells an extension what did happen. Nothing waits for a listener, and there is no hook that can refuse or delay: no extension can stall the music.

**An extension adds, and never replaces.** A provider answers beside Songstress's own sources, in the order the admin sets. An extension draws inside the places given to it, never over Songstress's own interface.

**Nothing is allowed until a person allows it.** The manifest asks for each permission with a reason in plain words. The server's admin grants them; what concerns one member's listening, that member grants for themselves.

### The sandbox

Code runs with nothing but the JavaScript language and the `songstress` API.

- **There:** ECMAScript 2023 (promises, async functions, iterators), timers, and `console.log`, which writes to the extension's log, for the server's admins to read (its page in Manage, Show its log; `songstress dev` prints it). Client code's lines go there from every app (API 0.1.18: an older app, or an older server, keeps them out of it), with the app's note of why it stopped an entry, each marked with the kind of app it came from (`web`, `desktop`, `ios`, `android`), never with whose; on the web and the desktop they are in the browser's console too, led by the extension's id, at their own level (`log` and `info` as information, `warn`, `error`). The log takes 120 lines a minute from one member's apps and 480 from all of them together, and says when it leaves some out; a line longer than 8 KiB is cut, and one written while the server can't be reached is lost. Every member's app writes to it, so a line never tells what a member plays, types or keeps. An address in a line of the log, in a failure's words or in a run's progress loses its sign-in and every value of its query, whose names stay (`http://nas.local:8096/Items?api_key=…`), as a key said by its name does (`token=…`, `sid=…`, a `Cookie:` header to the end of its line).
- **Not there:** `fetch` (use `songstress.net.fetch`), the DOM, every Node.js API, the file system, `eval`, `new Function` and WebAssembly. On the server do not count on `URL`, `TextEncoder`, `crypto` or `Intl` either, and dates are in UTC. Bundle what you need.
- **One file.** An entry is one classic script with everything bundled into it and no `import` or `export` left: a bundler's IIFE output. An app's sandbox cannot load a module. Code cannot read a file of its package either: what it needs is bundled in, data as an import (`import pets from './pets.json'`) and, from `songstress build` 0.1.17, a file's own text as a string with `?raw` (`import source from './example.tsx?raw'`, the default export, as Vite reads it, so a test Vitest runs is handed the same string; `songstress/sandbox` types it). The file is the extension's own: in its folder once links are followed, or a dependency's, reached by its package's name. One outside is refused, naming it, since a build must not depend on what is outside the package. It is UTF-8, kept as it is (a byte-order mark and CR LF line ends too); one that is not is refused, to be shipped as an asset instead. Any kind of file and no cap of its own: its bytes count toward the entry's and the package's caps as any others do (section 3). A file two entries import is in each bundle; to keep one copy, import it in the server entry alone and hand a page what it shows through a command or its render.
- **Limits on the server.** 64 MiB of memory, and for one call the time of what it answers, as the server holds it: a hook 30 seconds (the host's own deadline, which no call passes), but `onDisable` and `onUninstall` ten; what a person waits for 15 (a command run, by a person or by client code's `execute`, a page, a panel, a status item or an overlay rendered, a route's request, each half of a sign-in); a provider's answer 10 for `lyrics` and `scrobble`, 15 for `search`, `links`, `lookup` and `artwork`, and 25 for the rest; a job's run 28 (section 9, "Jobs"); the entry's top level, as it loads, 10. Past it the call is stopped (`limit-exceeded`). A timer does not keep a call alive past the promise it returned.
- **Instances on the server.** The server runs an entry in two instances at most, the second made when a call finds the first busy, and in a third while a run of one of its jobs is under way. Each loads the entry for itself, with variables of its own, and carries out one call at a time; the hooks are told one event after another, in one of them. A call that finds every instance busy waits its turn, its wait counted in its time. Each has 1,024 handlers and listeners registered at most, more than a manifest can declare; a register past them throws `limit-exceeded` (256 before API 0.1.18). So what one call leaves in a variable the next may not find, and every variable is gone when the extension starts again: what must last, or is shared by two calls, is kept in `storage`.
- **A change while a call is under way.** An update, and a change of what an extension may do, start its server entry again, with new variables. A call that had not begun is carried out by the code that runs from then on. One under way finishes in the code it began in, up to its own time, when the change took nothing back (an update that may do as much, a permission granted): for that long two versions run side by side, on one `storage`, and the new one hears its first event once the old one is done with its own. When something was taken back (a permission gone, a host or a device the permission no longer names), and when the extension is switched off or removed, a call under way ends at once. Whoever waits is told that the extension was changed, switched off or stopped, and it counts as no crash. (API 0.1.18: a server before it ended every call under way at any change, as crashed.) An entry that does not load as changed (its top level throws, in the new version or once a register it was refused is taken) leaves the one before it running, unless something was taken back. Its page in Manage says that it did not load, and why, and until it does its reliable events wait and its jobs queue nothing, as while it is stopped. (API 0.1.18: a server before it said so of a new version alone, never of a permission granted.)
- **Crashes on the server.** Code that uses up its memory, calls itself without end, or is still running (not waiting) when its call's time is up has crashed, whatever the server had called: its instance is thrown away and another made. A call that throws, one whose promise is still waiting when its time is up, one that was given up on (the person closed the page) and one that a change of the extension ended are no crashes. The third crash in five minutes stops the extension on that server, for everyone, until it is started again. The admins are told, its page in Manage says how its code died, and an admin starts it again there. An update, a change of what it may do, switching it off and on, and Songstress itself starting again start it too; a saved setting does not. Until then its reliable events wait for it (section 7), its jobs queue nothing and a run already queued ends skipped (section 9), it is told no play as it starts, its sources are not asked, and a person who opens a page of it or runs a command is told that it is not working right now.
- **Limits in an app.** Client code that stops answering, or floods the app with messages, is stopped, and it starts again when something next needs it; stopped three times in ten minutes, it is held back in that app until ten minutes after the first of the three, or until the app starts again, while the extension's server entry and the other apps go on. A flood is more than 500 messages or 8 MiB of text in a second (one message of up to 1 MiB is always taken). A hook, and `settings.onChange`, takes 64 listeners, and 1,024 calls may wait for their answers at once: past either, the code is stopped too. A cap on how many run at once never fails a call: one past it waits its turn, first come first served, within its deadline (API 0.1.17; before it, such a call was refused at once). The app carries out 32 of the code's calls at once, and one past them waits 30 seconds at most for its turn (`limit-exceeded`, saying so). The reads the server pays most for (the catalogue's lists, a song's lyrics, a member's history and top lists, and the extension's own files read and listed) are twenty at once, then four a second (ten, then one, before API 0.1.18), and two out at once at most: one past either waits its turn, so `Promise.all` of many lists is answered two at a time. Each has 20 seconds from when it was asked, its wait counted: one with no answer by then is `limit-exceeded`, saying whether it was still waiting its turn. The server counts them again.
- **JSON at the border.** Everything that crosses between an extension and Songstress is JSON: no function, no date object, no binary value.

## 2. A complete example

Tunelog Scrobbler sends each member's plays to their own profile on a made-up service. It is a whole extension: a manifest and one server entry. Both files are in `examples/tunelog/`, and the package's tests check the manifest, compile the code against the API and run it.

`songstress.json`:

```json
{
  "$schema": "https://songstress.app/schema/extension/v1.json",
  "manifestVersion": 1,
  "id": "acme.tunelog",
  "name": "Tunelog Scrobbler",
  "version": "1.2.0",
  "description": "Sends what you play to your Tunelog profile, what is playing now included.",
  "engines": {
    "songstress": "^0.1.9"
  },
  "license": "MIT",
  "repository": "https://github.com/acme/songstress-tunelog",
  "about": [
    "Tunelog Scrobbler sends each song you finish to your Tunelog profile, and shows there what is playing now.",
    "Every member signs in with a token of their own, so each profile holds only its own plays."
  ],
  "sponsor": {
    "url": "https://github.com/sponsors/acme"
  },
  "categories": [
    "scrobbling-stats"
  ],
  "keywords": [
    "scrobble",
    "tunelog",
    "stats"
  ],
  "icon": {
    "path": "assets/icon.png",
    "width": 512,
    "height": 512
  },
  "banner": {
    "path": "assets/banner.png",
    "width": 1280,
    "height": 720
  },
  "screenshots": [
    {
      "path": "assets/settings.png",
      "width": 1280,
      "height": 800,
      "caption": "Connecting a Tunelog account",
      "platform": "web"
    },
    {
      "path": "assets/phone.png",
      "width": 1179,
      "height": 2556,
      "caption": "The same setting on a phone",
      "platform": "ios"
    },
    {
      "path": "assets/profile.jpg",
      "width": 1280,
      "height": 800,
      "caption": "Plays arriving on the profile"
    }
  ],
  "entry": {
    "server": "dist/server.js"
  },
  "hooks": {
    "server": [
      "onPlay",
      "onScrobble"
    ]
  },
  "permissions": {
    "network": {
      "reason": "Send your plays to Tunelog.",
      "hosts": [
        "api.tunelog.example"
      ]
    },
    "listening.read": {
      "reason": "Know what you play, to send it to your profile."
    },
    "storage": {
      "reason": "Keep the plays that could not be sent yet."
    }
  },
  "contributes": {
    "settings": [
      {
        "key": "token",
        "type": "secret",
        "title": "Tunelog token",
        "description": "From your Tunelog account, under Settings and then API.",
        "scope": "user",
        "required": true
      },
      {
        "key": "nowPlaying",
        "type": "boolean",
        "title": "Show what I am playing",
        "scope": "user",
        "default": true
      }
    ],
    "commands": [
      {
        "id": "test-connection",
        "title": "Test the connection",
        "run": "server"
      }
    ],
    "menus": {
      "settings/actions": [
        {
          "command": "test-connection"
        }
      ]
    }
  }
}
```

`src/server.ts`, bundled to `dist/server.js`:

```ts
// Tunelog Scrobbler: the server entry of the example in SPEC.md.
// It sends each member's plays to their own Tunelog profile.

import { songstress, type NetRequest, type Song } from 'songstress/server'

// Every address the extension reaches, written out. The manifest's `network`
// permission names the same host, and Songstress lets no request go elsewhere.
const tunelog = {
  nowPlaying: (request: NetRequest) => songstress.net.fetch('https://api.tunelog.example/v1/now-playing', request),
  listens: (request: NetRequest) => songstress.net.fetch('https://api.tunelog.example/v1/listens', request),
  profile: (request: NetRequest) => songstress.net.fetch('https://api.tunelog.example/v1/me', request),
}

interface Listen {
  title: string
  artist: string
  album?: string
  playedAt: string
}

/** A request signed with one member's token. */
function signed(token: string, body?: object): NetRequest {
  return {
    method: body ? 'POST' : 'GET',
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  }
}

const named = (song: Song) => ({ title: song.title, artist: song.artist, album: song.album })

// A song started in one of the member's apps: show it on their profile, when
// they want that. onPlay is live and may be missed, which suits "now playing".
songstress.hooks.onPlay(async (song, play) => {
  const member = { userId: play.userId }
  const token = await songstress.settings.get<string>('token', member)
  const wanted = await songstress.settings.get<boolean>('nowPlaying', member)
  if (token && wanted !== false) await tunelog.nowPlaying(signed(token, named(song)))
})

// A play counted. onScrobble is the reliable one: a play made offline arrives
// later with the time it really happened. What Tunelog does not take now is
// kept in the member's part of the store and sent with the next play.
songstress.hooks.onScrobble(async (song, play) => {
  const member = { userId: play.userId }
  const token = await songstress.settings.get<string>('token', member)
  if (!token) return
  const waiting = (await songstress.storage.get<Listen[]>('waiting', member)) ?? []
  const listens = [...waiting, { ...named(song), playedAt: play.playedAt }]
  const answer = await tunelog.listens(signed(token, { listens })).catch(() => null)
  const sent = answer !== null && answer.status < 300
  await songstress.storage.set('waiting', sent ? [] : listens.slice(-500), member)
})

// The "Test the connection" button of the settings page.
songstress.commands.register('test-connection', async (_input, context) => {
  const token = await songstress.settings.get<string>('token', { userId: context.userId })
  const answer = token ? await tunelog.profile(signed(token)).catch(() => null) : null
  const connected = answer?.status === 200
  const message = connected ? 'Tunelog is connected.' : 'Tunelog did not accept the token.'
  return { action: { type: 'toast', message, tone: connected ? 'success' : 'danger' } }
})
```

What to notice:

- The manifest lists the two hooks under `hooks.server`. Without that list the entry would never be started, and the validator says so (`ENTRY_UNUSED`).
- `onPlay` and `onScrobble` need `listening.read`, the request to `api.tunelog.example` needs `network` with that host, and the store needs `storage`. Each has a reason a person will read.
- The token is a setting of type `secret` and scope `user`: each member types their own, Songstress seals it, and only the server entry can read it. It is `required`, so nothing runs for a member who has not given theirs but the button that tests it; the code asks whether it is there for the servers older than API 0.1.18 that its range takes.
- Nothing is kept in a variable between calls. The plays that could not be sent wait in storage.
- The button on the settings page is a command, placed by `menus["settings/actions"]`. Its handler answers with an action, and the app shows the message.
- It listens with hooks, to show them. An extension whose one job is to report plays to a service can declare a `scrobble` provider instead (section 11): Songstress then hands it each play and tries again itself when the service fails.

## 3. The package

- **`songstress.json`** is at the root. It is UTF-8 JSON, at most 256 KiB, with objects and lists nested at most 16 deep and no key written twice in one object. No comments, no trailing commas, no byte-order mark.
- **Every path in the manifest** is a plain path from the package root, with forward slashes: `assets/icon.png`. No name in it is empty or ends in a dot or a space (so no `.`, no `..`, no leading or doubled slash), and it holds none of `\ : * ? " < > | % #`.
- **An entry** is one `.js` file: a classic script, readable JavaScript, with everything it needs inside it. No native code, no bytecode, nothing fetched when it is installed.
- **Images** are PNG for the icon and PNG, JPEG or WebP for the rest (`.png`, `.jpg`, `.jpeg`, `.webp`, in lowercase), and the manifest states each one's size in pixels. Whoever installs or lists the package holds the files to what the manifest says. An asset (section 5, `assets`) is at most 4 MiB.
- **A theme file** and **a view's HTML file** are named by the manifest and kept in the package. A theme file is section 12's, and a server holds it to that section when it installs the package; a view's own format is not part of this document.

**The archive.** A package travels as one ZIP archive: the file an admin uploads, the asset of a GitHub release, what a development build sends to a server. Its root is the package's root: `songstress.json` at the top, with no folder around it. `songstress pack` writes one, and `songstress dev` sends one (README, "The command"). A server installs it only when all of this holds:

- It is at most 32 MiB, holds at most 512 entries, and unpacks to at most 64 MiB, no file over 16 MiB. `songstress pack` (and `dev`) refuses a package over 32 MiB or a file over 16 MiB, naming its largest files and the largest files `?raw` brought into them.
- It is one plain archive. Nothing comes before its first file or after its directory (so no comment), nothing lies hidden between its files, no two entries share one file's data, nothing is encrypted, it is not ZIP64, and each file is stored or deflated.
- Every path in it is a plain path, as above, of at most 200 bytes and at most 8 folders deep; UTF-8, and marked as UTF-8 when it is not ASCII; and no two paths name one file on a file system that ignores letter case or Unicode normalisation. There is no link, device or pipe.
- Every file is JavaScript (`.js`), JSON (`.json`), a source map (`.map`), HTML (`.html`), CSS (`.css`), Markdown (`.md`), text (`.txt`), PNG, JPEG or WebP (`.png`, `.jpg`, `.jpeg`, `.webp`), each extension in lowercase; or a `LICENSE`, `LICENCE`, `NOTICE`, `COPYING`, `README`, `CHANGELOG` or `AUTHORS`. Text is UTF-8, with no control character but tab, line feed, form feed and carriage return, so neither a native binary nor QuickJS bytecode passes, whatever its name.
- Nothing in it runs when it is installed: no `node_modules` folder, and no `package.json` with one of npm's install scripts (`preinstall`, `install`, `postinstall`, `prepublish`, `preprepare`, `prepare`, `postprepare`) or dependencies to fetch.
- Every file the manifest names is in it, and every image the manifest names is the type its name says, at the size the manifest states. An asset is at most 4 MiB, and a package's assets hold 67,108,864 pixels (four of 4,096 by 4,096) in all at most (`asset-too-large`); an asset is a still image, never an animated PNG (one with an `acTL` chunk) or an animated WebP (`image-invalid`).

**A release.** A server installs from a GitHub release, never a branch: a release that is neither a draft nor a prerelease, carrying the package as its one asset whose name ends in `.songstress`, named `<id>-<version>.songstress` (`acme.tunelog-1.2.0.songstress`). The server holds the asset to the SHA-256 GitHub publishes for it, so upload the asset as it is; an immutable release, and an attestation of the asset, are shown to the admin installing it. A repository holds its extensions one of two ways, and its tags say which:

| A repository of | Holds | A release is tagged | Its latest release |
|---|---|---|---|
| one extension | `songstress.json` at its root | the version: `1.2.0` or `v1.2.0` | the repository's latest full release |
| several | each in a folder of its own, of any name, `<folder>/songstress.json` (the official repository names it by the id's name, `soundcloud/` for `songstress.soundcloud`; `create-songstress-extension` by the whole id, `acme.lamp/`), with shared code beside them; each id once | `<id>@<version>`, the whole id: `songstress.soundcloud@1.2.0` | the newest full release whose tag names that id, by version; another extension's releases are not its own |

A link to a repository of one installs its latest release. A link to a repository of several names the extension, or a release of it (`…/releases/tag/songstress.soundcloud@1.2.0`); a link to such a repository alone is answered with the extensions it holds, to pick from. An update follows the extension's own releases either way, and a release's tag must say the package's version (and, in a repository of several, its id). `songstress check` checks a folder of either kind, or one extension's folder in a repository of several, and says what each release is called; `songstress pack` writes the asset.

## 4. The manifest

Every object in the manifest is closed: a field this document does not name is an error, not something ignored. Text is one line, in one language, and holds no control and no character that draws nothing or turns the direction of text (`TEXT_UNSAFE`); the joiners, direction marks and variation selectors that scripts and emoji need are fine (`corpus/README.md` lists every range). Lengths are counted in characters.

### Identity and versions

| Field | Required | What it holds |
|---|---|---|
| `$schema` | no | The schema's address, `https://songstress.app/schema/extension/v1.json`, so an editor checks the file as you type. |
| `manifestVersion` | yes | `1`. |
| `id` | yes | `publisher.name`: the extension's identity, which never changes. Each part is lowercase letters, digits and single hyphens; 80 characters at most. A publisher may not be named like a part of the API (`ID_RESERVED`): `commands`, `hooks`, `host`, `jobs`, `library`, `listening`, `net`, `network`, `player`, `providers`, `queue`, `routes`, `secrets`, `settings`, `storage`, `themes`, `ui`, `users`. The publisher `songstress` is Songstress's own: a `songstress.*` id comes from the official list alone, and a server refuses one installed from a GitHub link or a file (`ID_RESERVED` at `/id`). |
| `name` | yes | The name people see. 1 to 50 characters. Any name: nothing refuses one for what it says, `Songstress` itself among them. |
| `version` | yes | The extension's own version, a [semantic version](https://semver.org) such as `1.4.0` or `2.0.0-beta.1`. A release is tagged with it. |
| `description` | yes | One or two sentences, shown under the name. 1 to 160 characters. |
| `engines.songstress` | yes | The versions of the extension API the extension runs on, as a range (section 14). `^0.1.0` is the usual answer. Never `*`. |

### Listing

| Field | Required | What it holds |
|---|---|---|
| `license` | for a listing | The code's licence, as an SPDX identifier: `MIT`, `Apache-2.0`. |
| `repository` | for a listing | Where the source lives, an https address. A listing needs `https://github.com/owner/name`. |
| `sponsor.url` | no | Where people can support the author, an https address. |
| `homepage` | no | The extension's own page: its site or its documentation, an https address. |
| `demo` | no | Where it can be seen at work: a video or a live demo, an https address. |
| `support` | no | Where people ask for help: an issue tracker, a forum, a chat, an https address. |
| `about` | for a listing | What the extension is and does, at length: the Description of its page in the Marketplace and in the apps. A list of one to 16 blocks of prose (below). |
| `useCases` | no | What people use it for: one to eight lines of up to 240 characters, each read as a block of prose is. The Use cases of its page. |
| `howItWorks` | no | How it works: what it asks its service, what it keeps, what it changes. One to 32 blocks of prose. The How it works of its page. |
| `categories` | for a listing | A list of exactly one of: `sources`, `lyrics`, `metadata-artwork`, `scrobbling-stats`, `discovery`, `playback-audio`, `visualisers`, `themes`, `social-jam`, `library-tools`, `integrations`, `server-worker`. |
| `keywords` | no | Up to twenty tags, each up to 30 lowercase letters and digits with single dots or hyphens between them. |
| `platforms` | no | The apps the extension's interface and client code work in: `web`, `desktop`, `ios`, `android`. Left out, all four. It says nothing of the server entry, which reaches every app. |

**Prose.** A manifest's text is one line, so a page's longer text is a list of blocks, each a line of up to 600 characters: a paragraph, a heading (the block starts with `## ` or `### `) or a list item (it starts with `- `; items that follow one another make one list). Inside a block, `**bold**`, `*emphasis*`, a span in backticks and `[a link](https://example.com)` are read as Markdown, and a link goes only to an https address. Nothing else is: HTML, an image, a table are shown as the text they are, so a page can show what an author wrote and nothing an author did not. A page's copy as Markdown is the blocks, a blank line between them. `songstress/prose` reads them as every page does (`parseProse`, `proseSpans`, `proseToMarkdown`), and carries nothing else.

### Images

Each image is an object with its `path` and its real `width` and `height` in pixels.

| Field | Required | What it holds |
|---|---|---|
| `icon` | for a listing | A PNG of exactly 512 by 512. |
| `banner` | no | The wide image of the extension's card: PNG, JPEG or WebP, 16:9, a hundredth more or less (`BANNER_NOT_16_9`), from 1280 by 720 to 3840 by 2160. |
| `screenshots` | for a listing | One to ten captures, each 320 to 3840 pixels a side, with an optional `caption` (up to 120 characters, also read by screen readers) and the `platform` it was taken on. A listing needs one. |

### Code

| Field | Required | What it holds |
|---|---|---|
| `entry.server` | no | The path of the server entry's `.js` file. |
| `entry.client` | no | The path of the client entry's `.js` file. |
| `hooks.server` | no | The hooks the server entry listens to (section 7). |
| `hooks.client` | no | The hooks the client entry listens to. |

Whatever needs code needs its entry (`ENTRY_REQUIRED`), and an entry that nothing would ever start is an error too (`ENTRY_UNUSED`).

### Permissions

`permissions` is an object keyed by the permission's name. Each value has a `reason`, 10 to 200 characters, in words the person granting it will read. Section 8 says what each permission allows.

```json
"permissions": {
  "network": { "reason": "Send your plays to Tunelog.", "hosts": ["api.tunelog.example"] },
  "listening.read": { "reason": "Know what you play, to send it to your profile." }
}
```

- `network` also takes `hosts`: up to 20 public hosts, each by name (`api.example.com`) or as every host under a domain (`*.example.com`), with an optional port. Never an address, a scheme, a path, a bare `*` or a whole top-level domain. A server may also refuse a wildcard over a domain under which anyone can have a name (`*.github.io`, `*.co.uk`): name the domain that is yours. From API 0.1.17 it may leave `hosts` out, for a server each person runs at an address of their own: the admin then names up to 20 when granting, each a public host by its exact name (`music.example.com`), with an optional port, never a wildcard, an address or a name of a home network, and may change them later. An address is refused in both places because Songstress takes audio from a public host over https alone, which goes by a name: an extension allowed one would find songs that never play. Until the admin names a server, the permission reaches nothing. Such a manifest asks for `"songstress": "^0.1.17"`: a host before that refuses it.
- `network.local` may take `targets`: up to 20 targets on the user's own network, each an IPv4 address (`192.168.1.20`), a block (`192.168.1.0/24`) or a host name (`nas.local`), the address and the name with an optional port. An address or a block must lie inside `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16` or `127.0.0.0/8` (`NETWORK_LOCAL_NOT_PRIVATE`). Left out, the admin names the targets when granting. A target by a public name (`music.example.com:8096`) may lead to any device on the user's network but never to the server's own machine; a home network's name (`nas.local`, `nas`) and an address may.

A permission the manifest needs and does not ask for is an error (`PERMISSION_REQUIRED`), and so is one it asks for and could never use (`PERMISSION_UNUSED`).

## 5. What an extension contributes

Everything under `contributes`. An id is lowercase letters, digits and single hyphens, starts with a letter, is at most 40 characters, and is unique among its kind (`DUPLICATE_ID`). A title is 1 to 60 characters; a description is 1 to 160. An `icon` is a name from Songstress's icon set, in the same form as an id; a name an app does not know is drawn as the extension mark. The set is `ICON_NAMES` in `songstress/ui`, which every app draws from: `add`, `album`, `artist`, `calendar`, `chart`, `check`, `clock`, `close`, `cloud`, `copy`, `download`, `edit`, `extension`, `external`, `filter`, `flame`, `folder`, `globe`, `headphones`, `heart`, `image`, `info`, `key`, `library`, `link`, `list`, `lock`, `lyrics`, `mic`, `music`, `notification`, `pause`, `people`, `person`, `play`, `playlist`, `queue`, `radio`, `refresh`, `remove`, `search`, `server`, `settings`, `share`, `shuffle`, `sparkles`, `star`, `sync`, `tag`, `timer`, `trash` and `warning`.

### `commands`

Named actions that code carries out. Up to 200.

| Field | Required | What it holds |
|---|---|---|
| `id` | yes | The name code registers the handler under: `songstress.commands.register(id, handler)`. |
| `title` | yes | The label of the menu item or button that runs it. |
| `run` | yes | `server` or `client`: the entry that holds the handler. |
| `admin` | no | `true`: only an admin of the server may run it (API 0.1.18). Left out, any member who has the extension may. |
| `description`, `icon` | no | What it does; the icon beside the title. |

**Whose a command is.** Any member who has the extension may run a command that isn't marked `admin`, wherever its button stands: an app runs one by asking the server, and so can every member who is signed in. The handler's `userId` names who ran it. A condition, `when: "admin"`, hides a button and refuses nothing.

`admin: true` holds a command to the server's admins, whichever entry has its handler and whatever names it: a menu, a button of the settings page, an `invoke`, a form, a question's answer, an upload, `commands.execute`. Anyone else finds it in no menu and no entry of the sidebar. Where a press reaches it all the same it runs nothing, the handler hears nothing, and the person reads "Only an admin of this server can run “Test the connection”." The server answers `403` with the code `admin-required`, and client code's `commands.execute` rejects with `permission-denied`. The app holds one of the client entry's by itself, as that code runs on the member's own device: what no member may ever do belongs in the server entry.

`songstress check` notes a command that is a button of the settings page and stands nowhere else, in an extension with a setting or a sign-in of the server's, and doesn't say whose it is (`COMMAND_ANY_MEMBER`): `admin`, `true` or `false`, says it. `testdata/data/admin-commands.json` is the table that the server, the apps and `songstress/testing` are each held to.

### `menus`

Where commands appear. An object keyed by location; each value is a list of up to ten `{ "command": "<id>" }` items, each naming a declared command (`MENU_COMMAND_UNKNOWN`), none twice in one menu (`DUPLICATE_ID`). An item may have a `when`: a condition it shows under (section 10, "Conditions").

```json
"menus": {
  "song/context": [{ "command": "add-to-chart", "when": "signedIn && !favorite" }],
  "player/actions": [{ "command": "open-visualiser", "when": "views && platform != 'ios'" }]
}
```

| Location | Where | The handler's input |
|---|---|---|
| `song/context` | A song's menu | The song |
| `album/context` | An album's menu | The album |
| `artist/context` | An artist's menu | The artist |
| `playlist/context` | A playlist's menu | The playlist |
| `queue/item` | The menu of a song waiting in the queue | The song |
| `player/actions` | The player's own menu | The song that is playing |
| `sidebar` | The sidebar of the web and desktop apps | Nothing |
| `settings/actions` | Buttons under the extension's settings: an admin's, and each member's own ("The settings form" below) | Nothing |
| `genre/context` | A genre's menu | The genre, `{ name }` (`Genre`) |
| `search/result` | The menu of a song, album, artist or playlist Search found | That item, as its own menu hands it |
| `overlay/menu` | The menu on one of the extension's overlays' name chip | `{ overlay }`, the overlay's id |

A song, an album, an artist or a playlist is handed over whole to an extension granted `library.read`, and by its `{ id }` alone to any other, whichever entry runs the command. A playlist is whole only when it is public or, with the member's yes to `listening.playlists`, when it is their own or one of the server's shared ones (no owner: the smart playlists an admin makes); otherwise its `{ id }` alone. Client code is told such a shared one without `songCount` and `durationS` until the member also said yes to `listening.read` and `listening.history`: the app reads it as the member does, whose stars, ratings and plays its rules may choose by. An app that cannot read the thing just then (a phone off the network) hands its client code the `{ id }` too, and `null` says that the library no longer holds the song, the album or the artist. `CommandContext.kind` says which of the four it is (API 0.1.18), so a command placed in several menus, or in Search's, knows what it was handed. One table holds every host to it, `testdata/data/menu-picks.json`.

The three last came with API 0.1.13: `"songstress": "^0.1.13"`.

On phones an extension's items in a menu sit together in one "Extensions" submenu.

### `settings`

The settings Songstress draws and keeps for the extension: a list, in the order they are shown, of up to 100. Every setting has a `key` (the name code reads it by: letters and digits, starting with a lowercase letter), a `type`, a `title`, an optional `description`, and a `scope`.

| `scope` | Whose it is | Who reads it |
|---|---|---|
| `server` | The whole server's; the admin sets it | The server entry, and client code unless it is a secret |
| `user` | Each member's own | The server entry (naming the member), and that member's client code |
| `device` | Each device's own | Client code on that device |

| `type` | Drawn as | Also takes |
|---|---|---|
| `string` | A line of text | `default`, `placeholder`, `maxLength` (1 to 10,000), `required` |
| `secret` | A password field | `placeholder`, `required`. Its scope is `server` or `user`, and it has no default. Songstress seals it, never shows it again and never sends it to an app |
| `number` | A number | `default`, `minimum`, `maximum`, `step` (more than 0), `required` |
| `boolean` | A switch | `default` |
| `select` | One choice from a list | `options` (1 to 250 of `{ "value", "title" }`), `default` (the value of an option), `required` |

A default must be a value the setting itself would accept (`SETTING_DEFAULT_INVALID`), a `minimum` may not be above its `maximum` (`SETTING_RANGE_INVALID`), and no two options share a value (`SETTING_OPTION_DUPLICATE`). A secret holds 48 KB at most, and a `string` with no `maxLength` 64 KB as JSON, where a quote or a line break takes two bytes: a longer value is refused in words as it is saved, and what was kept before stays.

**A setting an update declares anew.** What was saved counts while the setting, as the installed version declares it, would take it: its `type`, its bounds, its `maxLength`, its options. A setting that holds a text now (`string`, `select`, `secret`) takes a number, or an on and off, as its text: `8080` as `"8080"`, on as `"true"`. What it would not take, such as a choice whose option the update dropped, reads as if nobody had saved it, wherever Songstress reads the setting (`settings.get`, a condition, the settings form, whether a `required` one is empty): its default, else undefined. It is kept all the same until somebody sets or clears the setting, so that a version that takes it again reads it again. What was saved of a setting that becomes a `secret` is sealed by the update itself, the server's and each member's own (one longer than the 48 KB a secret holds is forgotten): nothing of it stays in plain text. A secret whose setting becomes anything else is never opened, and reads as the default until somebody sets it. Hosts keep this from API 0.1.18 (an older one answered what was saved whatever the setting had become, and a text or a choice that looks like a number, `true`, `false` or `null` as that value). `testdata/data/kept-settings.json` is the table that the server, the apps and `songstress/testing` are each held to.

**A required setting.** `required` marks a setting the extension is no use without. While one is empty, Songstress runs nothing of the extension for whoever lacks it: for anyone while it is a `server` setting, for a member while it is their own `user` setting, on a device while it is that device's `device` setting (the server knows nothing of a device's settings, so what the server entry does goes on). A setting is empty when `settings.get` answers nothing or an empty text: a default fills it, and 0 is a number like any other. To save an empty text for a `required` setting is to clear it.

| Of the extension | While the setting is empty | Once it is filled in |
|---|---|---|
| A hook | The event passes by | Hears what happens from then on, nothing from before |
| A job | Its schedule queues no run, and a run already queued waits | What waited runs, and the schedule goes on |
| The server entry's `settings.onChange` | Waits | Told each setting changed meanwhile once, with what it holds then |
| A page, a panel | Its place says that the extension needs setting up and names the setting, with the way to it | Drawn there by itself |
| A status item, an overlay | Not drawn | Drawn |
| A command a person runs | Not run: the app tells them the same | Runs when it is next pressed |
| A provider | Not asked | Asked |
| A route | Answers `409` with `{ "error": "needs-setup", "message", "setup": { "key", "title", "scope" } }` | Answers |
| Client code | Not started, nor kept running; its `commands.execute` is `not-available` | Started when it is needed |

What fills a setting in always runs: the buttons of `menus["settings/actions"]` and what their answers ask or run, the sign-in, and the extension's own lifecycle hooks. None of it counts as a failure of the extension's, and saving the last setting is all it takes: nothing is switched off and on. Each person is shown the way to the setting they can fill in: an admin to the extension's page in Manage for the server's, a member to its page in their own Settings for theirs and for their device's; a member is told that an admin has to fill in the server's. Hosts keep this from API 0.1.18 (an older one ran the extension all the same, and only an app held back client code, for a device's setting). An app older than that is handed no client code while the server's or the member's own is empty; it says that a page could not be loaded, and tells a person who presses a command the server's own sentence. `testdata/data/required-settings.json` is the table of what is held back, for whom and how, that the server, the apps and `songstress/testing` are each held to.

**The settings form.** Every app draws the settings on the extension's own page, each scope where its owner sets it: the server's for the admin, a member's own, and this device's under "This device" (on a phone, "This phone"). A setting may name a `section`, up to 40 characters: the settings that name one section are drawn together under it as a heading, in the order the sections first come, and those that name none come first. The buttons of `menus["settings/actions"]` stand under them.

An admin has every one of those buttons on the extension's page in Manage, Extensions. From API 0.1.18 each member has theirs too, on their own page of the extension, under what they set for themselves: every button whose command isn't marked `admin`, each while its `when` holds. An extension with nothing but such a button for a member is still in that member's list. An admin's own page has none again, since Manage has them all. Where `engines.songstress` takes an API older than 0.1.18, no member has them: its author knew them as the admin's. Ask for `"songstress": "^0.1.18"` to show members theirs.

**A change is told.** `settings.onChange` hears a change to a setting the code reads, while its entry runs, as a `SettingChange` whose `value` is what `get` answers at that moment: the value saved, or, cleared, the setting's default, else undefined. A change starts no entry, and code started later reads what it needs.

- **In an app**, each save of the member's own setting or the server's in Settings, and each change of this device's, as `{ key, value }`. Never a secret, nor another member's setting.
- **On the server** (API 0.1.17; before it the server kept the listener and never called it), each save of the server's setting or a member's own, however it was saved, that changed what `get` answers: `{ key, value }`, a member's own with their `userId`, a secret's too, since the server entry reads it. A save that changed nothing tells nothing. It is told after the save is kept, never before, in the order the saves were kept, and as a live hook is told (section 7): once, to one instance of the entry (another reads the setting when it needs it), one at a time with the extension's hooks, through their queue, under the same deadline. Nothing of the save waits for it or fails with it: it is dropped when 64 of the extension's events are waiting already, when 256 saves are waiting to be told, or when its code is not running, and an extension an admin switched off hears nothing then or later.

### `pages`, `panels` and `status`

Interface drawn from a tree of Songstress's own components, in places Songstress gives it (section 10). Each names `render` (`server` or `client`): the entry that builds its tree, which registers the renderer under its `id`. What the server entry renders shows in every app. Each may have a `when` (section 10, "Conditions").

A page is a screen of its own, opened by an action, or from the apps' own navigation when it sets `sidebar`: the sidebar of the web and desktop apps, the Library tab of the phones. Up to 100: `id`, `title`, `render`, and optionally `icon`, `sidebar` and `when` (which holds back its navigation entry, never the page).

A panel is a section inside one of Songstress's own screens. Up to 10: `id`, `title`, `render`, `location`, and optionally `when`:

| `location` | Where the panel is drawn | Its renderer is told |
|---|---|---|
| `now-playing` | The player's Related tab, on the web and the desktop. The phones draw nothing there (section 10, "Status items") | The song playing, with `listening.read` and the member's yes, never while they listen privately (section 10, "Status items") |
| `home` | Home, after Songstress's own shelves | |
| `artist` | An artist's page | The artist |
| `album` | An album's page | The album |
| `playlist` | A playlist's page | The playlist, whole with `library.read` when it is public or, with the member's yes to `listening.playlists`, when it is their own or one of the server's shared ones; otherwise its `{ id }` alone |

A status item is the extension's state at a glance, in the player bar of the web and the desktop apps: a few words and an icon ("Sent", a check), in a tone, with what a tap does. The phones draw none (section 10, "Status items"). Up to 2: `id`, `title` (what it is, for people who do not see it), `render`, and optionally `icon` (shown until the renderer answers) and `when`.

```json
"status": [{ "id": "sent", "title": "Tunelog", "render": "server", "icon": "check", "when": "signedIn" }]
```

Status items, `when`, a `playlist` panel and a setting's `section` came with API 0.1.4, so a manifest that has one asks for it: `"songstress": "^0.1.4"`.

### `sidebar`

Entries in the sidebar's "Extensions" section (on a phone, the Library tab's "Extensions" group), each opening one of the extension's pages or views, or running one of its commands. Up to 5:

| Field | Required | What it holds |
|---|---|---|
| `id`, `title` | yes | Its name, by which code sets its badge (`songstress.ui.sidebar.setBadge`); its label |
| `page`, `view` or `command` | one of them | What it opens or runs: a declared page, view or command (`SIDEBAR_TARGET`) |
| `icon` | no | Its icon; left out, the extension's mark |
| `order` | no | 0 to 100, lower first among the extension's entries; left out, after those that say, in the order written |
| `when` | no | A condition it shows under (section 10) |

A page with `sidebar`, a view with `sidebar` and an item of `menus.sidebar` each ask for an entry too, as before: an app lists the declared entries first, then those whose target no declared entry has, five an extension in all. A view's entry opens it inside the app where it is `inApp` and the app draws in-app views, in the browser where the app opens views, and nowhere else.

### `overlays`

Floating boxes the app draws above its pages, the sidebar and the player bar, under everything that asks the person something (section 10, "Surfaces"). Up to 4:

| Field | Required | What it holds |
|---|---|---|
| `id`, `title` | yes | Its name, by which code registers its renderer and shows and hides it; what it is, on its name chip and in the extension's card |
| `size` | yes | `{ width, height }` in points: `width` 96 to 480, `height` 64 to 360 (the smallest window's page is 472 points high: a taller box, or its chip, would stand on the player's buttons) |
| `render` or `view` | one of them | The entry that builds its components (`server` or `client`), or one of the extension's views that is `inApp` (`OVERLAY_CONTENT`) |
| `anchor` | no | The corner of the page's area it starts in: `top-start`, `top-end`, `bottom-start` or `bottom-end` (left out). The person moves it from there |
| `interactive` | no | It takes the pointer and keys; left out, false: a decoration a click passes through |
| `when` | no | A condition it is drawn under |

### `context`

Keys the extension's code sets (`songstress.ui.context.set`), which its conditions read as `ctx.<key>` (section 10, "Conditions"). Up to 100, each a `key` (as a setting's), a `type` (`boolean`, `number` or `string`, a text of at most 100 characters) and optionally a `default` of that type (left out: false, 0 or empty).

Sidebar entries, overlays and context keys came with API 0.1.13: `"songstress": "^0.1.13"`.

### `views`

Free-form pages: the extension's own HTML file. An app opens a view written for the browser in the browser, apart from the app (section 10, "Views"): it gets no `songstress` API, and nothing of the app's storage or session. A view marked `inApp` is drawn inside the app where the app draws in-app views (below). Up to 50: `id`, `title`, `path` (an `.html` file), and optionally `icon`, `sidebar` and `inApp`. A view and a page are opened the same way, so they share their ids. An app may be unable to open views (section 6): offer a page for what must work everywhere.

With `inApp`, the view is a file `songstress build` made for the app: its HTML and CSS drawn inside the app, its code in a worker beside them, which changes the document only by the patches an app allows and hears the person through events (section 10, "Views"). Where an app does not draw in-app views it opens in the browser, as any view does. `inApp` came with API 0.1.13.

### `assets`

The package's own images, which its pages and panels show: an `image` block's source, a row's or a card's `image`, and a `sprite`'s source name one as `{ "asset": "<path>" }` (section 10). Up to 200, each a `path` (a PNG, JPEG or WebP file in the package, its ending in lowercase: `ASSET_TYPE`; each named once: `ASSET_DUPLICATE`) and its real `width` and `height` in pixels, 1 to 4,096. A server holds each file to its type and its size as it does the icon, refuses one over 4 MiB, and serves it to the apps by its SHA-256 (`GET /api/songstress/extensions/v1/assets/<sha256>`, to anyone, never as SVG): a tree names an asset by its path, never by an address, and a server tree that names one the manifest does not declare loses it. `songstress pack` carries every asset, and `songstress check` warns of one whose file is not the size the manifest says. Assets came with API 0.1.12, so a manifest that has them asks for it: `"songstress": "^0.1.12"`.

```json
"assets": [
  { "path": "assets/pet.webp", "width": 1536, "height": 1872 },
  { "path": "assets/mark.png", "width": 256, "height": 256 }
]
```

### `themes`

Themes for the picker. Up to 50, each with an `id`, a `label` (its name in the picker), an `appearance` (`dark`, `light` or `both`: the looks it has), and those looks: written here as `dark` and `light`, or in a theme file whose `path` it names (a `.json` file), never in both. Section 12 says what a look holds. A theme is data: it needs no entry and no permission.

```json
"themes": [
  { "id": "mocha", "label": "Catppuccin Mocha", "appearance": "dark", "dark": { "colors": { "background": "#1e1e2e", "text": "#cdd6f4", "accent": "#cba6f7" } } },
  { "id": "nord", "label": "Nord", "appearance": "both", "path": "themes/nord.json" }
]
```

### `providers`

Sources the extension adds beside Songstress's own. An object keyed by kind, each a list of up to five sources: `search`, `lookup`, `links`, `lyrics`, `metadata`, `artwork`, `artistInfo`, `scrobble`, `recommend`, `play`, `download`. Section 11 has each kind's fields and what its code answers.

### `jobs`

Work on the server, shown in Activity while it runs. Up to 100: `id`, `title` (as Activity shows it) and optionally when the job runs by itself: `every`, how often, as a number and `m`, `h` or `d` (`15m`, `6h`, `1d`), or `at`, a time of day by the server's own clock, `HH:MM` on a 24-hour clock (`03:00`), never both (`JOB_SCHEDULE`). Without either the job runs only when code starts it. `at` came with API 0.1.11: `"songstress": "^0.1.11"`.

### `routes`

JSON routes for signed-in callers, under a prefix that belongs to the extension. Up to 200: `id`, `method` (`GET`, `POST`, `PUT`, `PATCH` or `DELETE`) and `path`: segments of lowercase letters, digits, dots, hyphens and underscores, or `:name` for a part the handler reads (`/charts/:period`). Two routes may not answer the same method and path (`ROUTE_DUPLICATE`); the name of a `:name` part does not tell two paths apart.

### `signIn`

A sign-in to the service the extension reaches, which a person starts and ends in Songstress: one object, not a list.

| Field | Required | What it holds |
|---|---|---|
| `scope` | yes | Whose account it is. `server`: one account for the whole server, which its admin signs in. `user`: each member's own, which they sign in themselves, from their own page of the extension. |
| `title` | no | The service as the sign-in names it. Left out, the extension's name. |

It needs the server entry (`ENTRY_REQUIRED`), whose handler does the signing in (section 9), and the `secrets` permission (`PERMISSION_REQUIRED`): the tokens a sign-in is given are the extension's own secrets. It came with API 0.1.1, so a manifest that has one asks for it: `"songstress": "^0.1.1"`. Scope `user` came with API 0.1.7: `"songstress": "^0.1.7"`.

## 6. Where each part works

"Phone" is the iPhone, iPad and Android apps. A phone build made for an app store leaves three things out: the web views that run client code, free-form views, and the in-app catalogue of extensions. Everything an extension does on the server, its declared interface, its settings, and installing by link or QR code are in every build.

| Part | Server | Web and desktop | Phone | Phone build for a store |
|---|---|---|---|---|
| Server entry: hooks, providers, jobs, routes | Runs here | Reaches them | Reaches them | Reaches them |
| Client entry and its hooks | | Runs while the app is open | Runs while the app is open and in front | Not available |
| `commands` with `run: server` | Runs here | Yes | Yes | Yes |
| `commands` with `run: client` | | Yes | Yes | Not available |
| `menus` | | Every location | Every location but `sidebar`; an extension's items in a menu share one submenu | As a phone |
| `settings` | Kept here | Drawn | Drawn | Drawn |
| `pages` and `panels` with `render: server` | Rendered here | Drawn | Drawn, but for a `now-playing` panel | As a phone |
| `pages` and `panels` with `render: client` | | Drawn | Drawn, but for a `now-playing` panel | Not available |
| `status` | Rendered here with `render: server` | Drawn in the player bar | Not drawn | Not drawn |
| `sidebar` | | Entries in the sidebar | Entries in the Library tab | As a phone |
| `overlays` with `render: server` | Rendered here | Drawn, from the phone width up | None: a phone draws no overlays | None: a phone draws no overlays |
| `overlays` with `render: client`, or a `view` | | Drawn, from the phone width up | None: a phone draws no overlays | None: a phone draws no overlays |
| `context` | Kept here, for what the server entry sets | Read | Read | Read |
| A status item set from code | Kept here, for what the server entry sets | Drawn in the item's place | Not drawn | Not drawn |
| `storage.files`, and the `upload` action | Kept here; a member's image served to that member alone | Asked for, and drawn | Asked for, and drawn | As a phone |
| `views` | Serves the files | Opened in a tab of the browser (web) or the system's browser (desktop); with `inApp`, drawn inside the web app in Chromium browsers on a computer (Chrome, Edge and the others built on Chromium) and inside the Windows desktop app, opened in the browser in a phone's or a tablet's browser, Safari, Firefox and the macOS and Linux desktop apps | Opened in the in-app browser | Not available |
| `themes` | | Applied | Applied | Applied |
| `providers` | Runs here | Shows the results | Shows the results | Shows the results |
| `jobs` | Runs here | Shown in Activity | Shown in Activity | Shown in Activity |
| `signIn` | Runs here, and keeps the account's name | The admin signs in from the extension's page; a member signs in to their own account (scope `user`) from their own page of it, in Settings | As the web | As the web |

On a phone, client code runs in a web view of its own, never in the app's own engine, so it needs an app that carries one. On the web and the desktop it runs in a hidden frame of its own, sandboxed to scripts alone, whose origin is no one's: it reaches none of the app's storage, session or network, nor the desktop's own calls, and speaks with the app only through the calls it was granted. The desktop runs it on macOS, Windows and Linux: what each system's web view hands a frame is taken from it, and a hostile extension is tried in the built app on Windows and on Linux. An app that can't run an extension's client code says so on the extension's pages in Manage and in Settings, and in place of a page that code would draw, and names the browser as the place to use it. One whose API version the extension does not take is not handed that code either, and says in the same places whether the app or the extension needs an update (section 14). An app without client code, or a build for a store, still draws everything else an extension declares; the server entry's work goes on for it as for any app. A view written for the browser opens in the browser on every app; a view marked `inApp` is drawn inside the web app in Chromium browsers and inside the Windows desktop app, and opens in the browser everywhere else (section 10, "Views").

Nothing of an extension appears on a watch, in a car or in a widget.

An extension does not have to guess which app it is drawing for. Every render and every command run by a person is told the app (`client` in its context), and `songstress.host.info()` tells client code about its own:

```ts
const { client } = await songstress.host.info()
if (client?.capabilities.views) { /* offer the free-form view */ }
```

`ClientInfo` holds the `platform`, the version of the component vocabulary the app draws (`ui`), and its `capabilities`: `clientCode` (it runs client entries), `views` (it opens free-form views), `canvas` (it draws a canvas of client code's, which the app asks of the engine it runs in: the web, the Windows desktop, the macOS desktop from 13.3 and the Linux desktop with WebKitGTK 2.46 or later; an app older than API 0.1.12 leaves it out), `overlays` (it draws overlays: true on the web and the desktop, false on every phone), `inAppViews` (it draws in-app views inside it: the web app in Chromium browsers on a computer and the Windows desktop alone; both left out by an app older than API 0.1.13) and `redraws` (it draws a page, a panel, a status item or an overlay the server entry renders again once a command run from it ends, section 10, Actions: every app from API 0.1.17; an older one leaves it out). An app may draw an older vocabulary than this package describes: a renderer that answers something newer than `client.ui` for an app is drawn there as "needs a newer app".

## 7. Hooks

A hook is delivered only when the manifest lists it under `hooks.server` or `hooks.client`, with the entry (`ENTRY_REQUIRED`) and the permission it needs (`PERMISSION_REQUIRED`). A listener's first argument is the thing itself, its second what is known of the moment:

```ts
songstress.hooks.onPlay((song) => { /* … */ })
```

An extension hears its events one at a time, in the order they happened: no two of its listeners run at once, so a listener may read what it keeps, wait, and write it again. Nothing waits for a listener but that extension's own later events, and none of it is in playback's path: under a flood, a live event is dropped rather than the music made to wait.

### Server hooks

They see every app of every member who granted the extension their listening, phones included. A play started from a car, or from a watch that controls the phone, goes through the phone's player and is reported like any other.

| Hook | Fires when | Permission | How far to trust it |
|---|---|---|---|
| `onPlay` | A member started a song: their app reported it, about a second in, once for each song | `listening.read` | Live only. A play that starts offline is never reported, a locked Android phone may report late or not at all, a watch playing on its own reports none, and a song radio, Auto DJ or Smart Shuffle streams from a source before it is in the library reports nothing. Use it for "now playing" |
| `onScrobble` | A play counted: half the song, or four minutes of it, was heard | `listening.read` | Reliable. A play made offline waits on the device and arrives later, with the time it really happened (`playedAt`) |
| `onFavorite` | A member marked a song, an album or an artist as a favourite, or took the mark away | `listening.read` | Reliable. Only a mark that changed: marking a favourite again is not told |
| `onPlaylistChange` | A public playlist was created, changed or deleted | `library.read` | Gathered. A playlist's changes within two seconds are one, gathered in memory and then kept; the first change told after a stop without warning says `overflow: true` (the server lost what it was gathering; one that stops cleanly keeps it). Playlists their owners keep private are not reported: one made public is `created`, one made private `deleted`, told as its members last saw it |
| `onLibraryChange` | Songs came into the library, changed or left it | `library.read` | Gathered. Ids only, 500 songs at most a call, gathered from the tracks a scan writes (20,000 at most between two refreshes) and told once the library's index serves them (after a scan); a call that says `overflow: true` means changes were lost (past the 20,000, or the server stopping between a scan and its refresh): read the library again. The server tells one such call when it starts after a stop that may have lost some |
| `onScanComplete` | A scan of the library finished | `library.read` | Reliable |
| `onRating` | A member gave a song, an album or an artist stars, or took them away | `listening.read` | Reliable. Only a rating that changed; 0 is no rating |
| `onAcquired` | A song came into the library through acquisition | `library.read` | Reliable, for a song the library's index served by the time acquisition ended: one it did not is not told here, and comes with the next `onLibraryChange`. The member who asked is named, by id, only when they said yes to the extension's `listening.read` before it happened, and never while they listen privately as the song lands (it would tell what they heard from a source) |
| `onAcquireFailed` | A song was looked for and could not be brought in | `library.read` | Reliable. What was wanted is told; the member who asked is named, by id, only when they said yes to the extension's `listening.read` before it happened |
| `onUserChange` | A member joined the server, changed the name they show, or left | `users.read` | Reliable |
| `onJamChange` | A Jam started, a member joined or left it, or it ended | `users.read` | Reliable. Members by id, only those who said yes to the extension's `listening.read` before it happened; the others are a count (`others`) |

The extension's own lifecycle needs no permission and is told to it alone, once each:

| Hook | Fires when | How far to trust it |
|---|---|---|
| `onInstall` | The extension was installed | Reliable: told once its code first runs, which for an install from a file is once an admin switches it on, however long after |
| `onUpdate` | The extension was updated; it is told the version before | Reliable: told once the new version's code runs |
| `onEnable` | An admin switched the extension on | Reliable: told once its code runs |
| `onDisable` | An admin is switching the extension off | Told before its code stops, which waits ten seconds at most for the listener; not told when its code is not running. A warning that the change is coming: should the server then fail to make it, the extension stays switched on |
| `onUninstall` | An admin is removing the extension | As `onDisable`; then its store, settings and secrets go, so its last words are for a service (revoking a token, say) |

A change an extension made in a member's name (`library.write`, section 9) is told to every other extension that hears it (`onFavorite`, `onRating`, `onPlaylistChange`), never back to the extension that made it: no loop of one's own making.

A server delivers `onPlay` at most once: an event it cannot hand over at once (a flood, or its extension host restarting) is dropped, never told late. Nothing a member does waits for an extension: the server keeps each event within moments, apart from the request that raised it. The two "gathered" hooks are kept as reliable ones are once gathered, and say `overflow` when what they gathered was lost. A "reliable" event is reliable from the moment the server has kept it: one it could not keep under an overload of events, or lost in a crash in that same instant, is not told (a play is kept from the play's own record, so no play counted is lost). It delivers every other server hook ("reliable") at least once, in the order the events happened (a play and another event of the same instant may come in either order), going back a week at most: an event is told again when the server or its host stopped while it was being delivered, when a change of the extension ended the call that heard it (section 1), or when the extension's code crashed in it (three times in all; then it is passed by, with a line in the extension's log), and one that happened while the extension's code was stopped (its host restarting, an update loading, a crash) is told once it runs again. A listener that throws, or whose promise rejects, has heard the event: it is not told again. Keep what you could not send in `storage`, and send it with the next event, as Tunelog does (section 2). What happened before an admin let the extension hear a hook (switched it on, granted the hook's permission, or installed a version that lists the hook) is not told to it, nor what happened while a required setting was empty (section 5; a member's own holds back their own events), nor while an admin had it switched off: switched on again, it starts at the log's end, and hears its own `onEnable` and what follows, with its own `onInstall` or `onUpdate` it was not told yet. One stopped by a failure (its third crash in five minutes, section 1, or a version that does not load) was never switched off: it keeps its place and catches up. So a listener that keeps or sends what it hears takes an event it has already seen as done; a play is its member's `userId` with its `playedAt`. An event that tells a member's own reaches only an extension that member said yes to before it happened: a play, before it was played, whenever it arrives.

### Client hooks

They follow the player of the one device the code runs on, and the app around it, while its app is open. In the background client code is stopped, and when the app comes back it is told the current state; what must not be missed belongs in a server hook. A client hook observes: none blocks, delays or refuses anything, none runs where the audio does, and the app holds each to a rate, telling a burst as its newest value.

| Hook | Fires when | Permission |
|---|---|---|
| `onPlay` | Playback started, or went on after a pause | `listening.read` |
| `onPause` | Playback paused | `listening.read` |
| `onTrackChange` | Another song became the current one | `listening.read` |
| `onSeek` | The listener moved to another place in the song | `listening.read` |
| `onVolumeChange` | The volume changed | none |
| `onQueueChange` | Songs were added to the queue, removed or moved | `listening.read` |
| `onProgress` | Playback moved on: at most once a second, while a song plays | `listening.read` |
| `onMessage` | The extension's own server code sent this member's apps a message (`ui.post`, section 10, "Live") | none |
| `onPlaybackState` | The person wants the song playing and its audio is loading or has stalled (`waiting`), a song played to its end (`ended`), or one could not be played (`failed`); at most four times a second | `listening.read` |
| `onShuffleChange` | Shuffle was turned on or off; at most four times a second | `listening.read` |
| `onRepeatChange` | What plays again changed; at most four times a second | `listening.read` |
| `onLyricsLine` | The line of the synced lyrics being sung changed (null between lines and for a song without synced lyrics), whether or not the lyrics are on screen; at most four times a second | `listening.read` |
| `onNavigate` | The app shows another page of Songstress: something of the library by kind and id, one of this extension's own pages, or one of the app's screens; never what a person typed, never another extension's page (that one is `{ screen: 'other' }`); at most twice a second | `listening.read` |
| `onAppearanceChange` | The app turned dark or light, or another theme came on | none |
| `onVisibilityChange` | The app came to the front or went behind; best effort when it goes behind: the listener has at most 250 ms before the app stops the code, so work there that takes longer may never finish | none |
| `onConnectionChange` | This device lost its server or found it again; at most once a second | none |
| `onFavorite` | The member marked a song, an album or an artist as a favourite in this app, or took the mark away; at most ten times a second | `listening.read` |

`onPlay` and `onFavorite` are the hooks both entries have. `onPlay` does not mean the same in each: the server's fires once for each song a member starts, the client's each time this device's player starts or resumes. `onFavorite` does: the server's tells every member's marks (each with their yes), the client's those of the member signed in, made in that app.

A client hook whose permission the member signed in has not given is listened to without an error, hears nothing, and the log says so once; their yes, when it comes, starts the client code again with it, and it hears from then. Only a hook that does not exist is refused (`not-available`).

## 8. Permissions

| Permission | Allows | Unlocks | Granted by |
|---|---|---|---|
| `network` | Requests to the public hosts it names, or those the admin names when it names none (API 0.1.17), over http or https. The address a name resolves to is checked when connecting and on every redirect | `net.fetch` | The admin |
| `network.local` | Requests to targets on the user's own network, from server code only; Songstress itself also fetches from there the songs and the pictures the extension names | `net.fetch` to those targets, in the server entry; `play` and `download` addresses, and pictures, on them (API 0.1.17) | The admin, who confirms twice |
| `library.read` | Reading the catalogue and hearing when it changes | `library.get…`, `search`, `list…` and `getLyrics`, from code of either entry (in an app, through the server); `onPlaylistChange`, `onLibraryChange`, `onScanComplete`, `onAcquired`, `onAcquireFailed` | The admin |
| `users.read` | Members' ids and display names, nothing else | `users.*`; `onUserChange`, `onJamChange` | The admin |
| `listening.read` | One member's plays as they happen, what they are playing now, what they like, and which page of Songstress they have open | `onPlay`, `onScrobble`, `onFavorite`, `onRating`; the client hooks but those that need none; `player.getState`, `queue.get`, `listening.now`; the song playing in a status item's, an overlay's and a now-playing panel's context; a list in their `rating` or `starred` order, or of their `liked`; a `scrobble` provider, which is handed members' plays | That member, for themselves, once the admin has allowed the extension |
| `listening.history` | Everything one member listened to before, and their top songs, artists and albums | `listening.history`, `listening.top`; a list in their `playCount` or `lastPlayed` order | That member, for themselves, once the admin has allowed the extension |
| `listening.playlists` | One member's own playlists, private ones too, beside `library.read` | `library.getPlaylist`, `getPlaylistSongs` and `listPlaylists` with `{ userId }` (in an app, the member signed in) for that member's private playlists and the server's shared ones; the same playlists whole on their page's panel and in their menu's command when that member is the one looking (sections 5 and 10) | That member, for themselves, once the admin has allowed the extension |
| `library.write` | Changing one member's library in their name, from server code: favourites, ratings and their own playlists, never a smart one or another member's | `library.setFavorite`, `setRating`, `createPlaylist`, `updatePlaylist`, `addToPlaylist`, `removeFromPlaylist`, `movePlaylistSong`, `deletePlaylist` | That member, for themselves, once the admin has allowed the extension |
| `library.acquire` | Asking for songs in one member's name, from server code: each counts toward their daily limit and shows in Activity as theirs | `library.acquire` | That member, for themselves, once the admin has allowed the extension |
| `player.control` | Starting, pausing, skipping and seeking the player of the device the code runs on, its volume, shuffle and repeat, playing songs, and adding to its queue and taking from what is still to come | `player.play`, `pause`, `next`, `previous`, `seek`, `setVolume`, `setShuffle`, `setRepeat`, `playSongs`; `queue.add`, `remove`, `move`, `clear` | That member, for themselves, once the admin has allowed the extension (API 0.1.18; before, the admin for everyone) |
| `providers` | Answering beside Songstress's own sources. Each source joins switched off or last | `providers.*.register` | The admin |
| `routes` | Serving the extension's own signed-in routes | `routes.register` | The admin |
| `jobs` | Scheduled and background work | `jobs.*` | The admin |
| `storage` | Keeping the extension's own data, under a quota | `storage.*` | Listed at install, no question asked |
| `secrets` | Keeping the extension's own credentials, sealed | `secrets.*`; `signIn.register` | Listed at install, no question asked |

A yes to one of the six that members grant is no yes to another: a scrobbler needs plays as they happen, a look back needs the past, a backup needs playlists, a tool that tidies needs to change them, a finder of songs needs to ask for them, a sleep timer needs the player, and each asks for what it needs.

**The player is each member's to let** (API 0.1.18). An admin used to grant `player.control` once, for everyone. The admin still decides whether the extension may ask, and each member then says yes or no for the player of the devices they use. Without their yes a call that starts, stops or changes what plays there, or what is still to come, is `permission-denied`, and `host.permissions()` says `ask-member`. A server's update takes it from nobody: every member there was as it moved to 0.1.18 counts as having said yes to each extension that held it then, in the words that extension says, and may take it back in Settings, Privacy. Someone who joins later is asked, and so is everyone by an extension installed or allowed later. A person's own press on a `play` or a `queue` action needs no permission, as ever (section 10). On an app older than 0.1.18, which shows no such ask, a member gives their yes in the web app.

**A member's yes is to what the ask said** (API 0.1.18). An ask shows the member the manifest's reason for the permission, and where the extension can send what it learns: each host the manifest names under `network` by name, whether it can connect to servers the admin named (a `network` that names no `hosts`), and whether it can reach devices on the server's own network (the targets of `network.local`), each while the admin grants it. No app learns an address at home, or whose server an admin named, so a member is never told which. The server keeps the words with the yes, the targets among them.

- **The yes holds, and the member is shown the change.** When an update gives another reason, or an update or a grant adds a host or a target, the ask in Settings, Privacy says "Changed since you said yes", with the new hosts, whether it can reach another server the admin named or another device, the new reason and the one before it, and two answers: keep allowing it, or stop. Fewer hosts, or none, is no change.
- **It pauses when the extension can send for the first time**: a public host now, and none when the member said yes; or a target now, and neither a host nor a target then. Until then nothing it learned could leave the server, so a yes to `listening.read`, `listening.history` or `listening.playlists` waits for another. A paused yes is no yes: an event of theirs passes by and is not told later, a call that needs it is `permission-denied`, `host.permissions()` says `ask-member`, and the member is told by a notification, which opens the ask: one for each version, and another when they said yes since and a further grant pauses that yes too. What the extension was told before stays in its store. If it can no longer send, the yes holds again as it did. A yes to `library.write`, `library.acquire` or `player.control` is not paused.
- **The admin is not asked again for a reason alone.** The update's page in Manage shows the new reason beside the one before, and beside each permission how many members have not answered since.

A yes said to a server older than API 0.1.18 counts as said to what the version installed then says. The yes of the admin who pushes a development build (`songstress dev`) follows each push. `testdata/data/changed-asks.json` is the table of cases the server and the apps are each held to; on the mock host a yes that paused is one taken back (`host.setGranted(permissions, { userId })`).

**What a member plays while listening privately is never told to an extension**, whatever yes it holds. A member turns private listening on to keep those plays to themselves, and a yes they gave before does not reach into it: such a play is in their own Stats and nowhere an extension reads. `listening.history` leaves it out, `listening.top` counts only the plays outside private listening, a list in their `playCount` or `lastPlayed` order counts none of them, `listening.now` answers `null` while it is on, no status item, overlay or now-playing panel is told the song playing, and neither `onPlay` nor `onScrobble` nor a `scrobble` provider is told of it; `onAcquired` names no member who listens privately as the song lands. In an app, while it is on, `player.getState` and `queue.get` answer `not-available` and no client hook that tells what plays fires. `onFavorite` and `onRating` are marks, not plays: private listening does not change them. A page of the library read for an extension is in the order it asks for alone: the member's pins, which lead the app's own lists, lead none of an extension's.

A call the manifest did not ask for, or that nobody granted, fails with the code `permission-denied`: its promise rejects, and the code can catch it. When an update asks for a permission the installed version did not have, the update waits until a person accepts it.

A register is answered at once, most often at the top of an entry, where a throw would stop everything after it. So one whose permission is not granted goes one of two ways, on the server, in every app and on the mock host alike, but for one difference by side:

- **Asked for, not granted** (the admin has not granted it, or in an app it is one of the six a member grants and the member signed in has not): it is **unheard**. It registers nothing and throws nothing: it hands back a `Disposable` that does nothing, the host counts the refusal, and the rest of the entry runs. The host says so once for each permission while the entry runs, however many registers need it: `unheard: jobs.register needs the jobs permission, which is not granted: registers that need it register nothing until it is`. The line is in the extension's log (section 1), an app's marked with the kind of app it came from; on the mock host it is a `console.warn` in the test's output. When the permission is granted, Songstress starts the entry again with it (the server at once, an app when it next needs the code), and the register lands; taken back, the entry starts again without it. What the entry kept in its own variables starts afresh, as at any start; what it stored stays. `host.permissions()` tells the entry where each one stands meanwhile.
- **Not asked for**: it can never work, so it throws `permission-denied` at once, naming the permission and where to ask for it (`jobs.register needs the jobs permission, which songstress.json does not ask for: add "jobs" to its permissions`). On the server that throw at the top level fails the load, and the admin reads it as the extension's error. In an app a hook is the exception, unheard as every app has always taken it and said once in the same words (`unheard: hooks.onPlay needs the listening.read permission, which songstress.json does not ask for: add "listening.read" to its permissions`), because an installed extension whose client code has such a dead hook loads in every app released so far, and an app update must never be what stops it. `songstress check` (API 0.1.18) warns of such a register where the code makes it, in the same words, when it is made as the entry loads (at a module's top level, nothing around it that might not run it: `REGISTER_UNASKED`); one in a function, behind an `if`, a `try`, a condition or `?.` it leaves alone, as the code may guard it.

`testdata/data/refused-registers.json` in this package is the table of cases the server, the apps and `songstress/testing` are each held to. The mock host takes a register the same way: `createMockHost({ granted })` names the admin's grants and `library.yes` each member's own, and `host.setGranted(permissions, { userId })` changes them as a test goes. A change Songstress starts the entry again for (the admin's grants, and in client code the yes of the member signed in) ends every registration the entry made, so a test imports the entry again to see the register land. `host.disable()` (API 0.1.18) switches the extension off as the admin does: on the server its `onDisable` listeners are told first (when the manifest lists the hook), then the code stops, every registration ends, and every target the test holds of it shows nothing, as an app takes down what it contributed (`drawn` null, `error` saying why); a job run still waiting ends, as the server skips it, and every in-app view the test holds closes, taking no more input; its code is told nothing more.

Code need not fail to find out. `songstress.host.info()`'s neighbour `songstress.host.permissions()` (API 0.1.17, no permission) tells where each permission the manifest asks for stands: `granted` (a call that needs it goes through), `ask-member` (the admin allowed it, and it is one of the six a member grants, which this member has not) or `ask-admin` (the admin has not granted it). Client code is told it for the member signed in; server code for the member it names with `{ userId }`, and with none the admin's grants, each of the six the admin allowed as `ask-member`. It tells the extension only its own; a host older than API 0.1.17 answers `not-available`. So an extension that guides a person says "allow it in Settings" where it would otherwise wait for a hook that never fires.

```ts
const permissions = await songstress.host.permissions()
if (permissions['listening.read'] === 'ask-member') { /* ask the member to say yes */ }
```

`net.fetch` from client code goes to the public hosts `network` names and nowhere else: never to a target of `network.local`, which server code alone reaches, and the server's host refuses such a request whatever the manifest asks for.

From API 0.1.17 Songstress fetches from `network.local`'s targets too, for the extension: the audio its `play` and `download` sources name there, and the pictures its providers' answers and its pages, panels and overlays name there. An install that already holds the grant needs no new yes, as its code could already read those answers; what is fetched is held to the same targets, and the connection to the address that was checked.

**No app learns an address at home.** A picture there leaves the server as an address of Songstress's own (`https://home.invalid/art?u=…`), the real one sealed inside it: only the server that made it can open it, only for the extension it was made for, and only while that extension is on, holds the grant and the target is still among its targets. It opens to a picture and to nothing else (JPEG, PNG, GIF, WebP or AVIF, told by its own bytes, at most 5 MiB). Taking the grant back stops it at once on the server; a device may show the copy it keeps for up to a day. The same picture has the same sealed address each time, so what was saved with it draws again after a restart. A page a source names at home (a biography's `url`, a credit's) is left out, as no member could be sent there. In the progress and the failure of a job a member asked for, and in what client code's `net.fetch` rejects with, an address at home reads "a server at home"; an admin reads its scheme, host, port and path there and in the extension's log, never its sign-in or a key (section 1). What an extension writes in its own text is its own to word: never put an address there.

**Nor does one learn a sign-in.** A cover's address may need a sign-in (a key in its query, say): Songstress fetches it itself, under your `network` or `network.local` grant, and no member sees it. The same sealed address stands for a picture on a public server the admin named (a `network` that names no `hosts`), whatever its address says, and for any other whose address holds a sign-in, by a key's name (`token`, `secret`, `signature`, `password`, `api_key`, as a part of it, or a session's `sid`) or as Subsonic's servers take one (`u` with `p`, or with `t` and `s`); it opens while `network` reaches its host. A page's address with a sign-in in it is left out.

What each permission lets an extension hear, hook by hook:

- **`listening.read`**, which each member grants for themselves: their own plays (`onPlay`, `onScrobble`), marks (`onFavorite`) and ratings (`onRating`), only from the moment they said yes; and their name, by id, where another hook tells what they did. Without it a member's own events never reach the extension, and they are never named in another's. In an app, their own player, what they mark and which page they have open (the client hooks).
- **`listening.history`**, which each member grants for themselves, unlocks no hook: it is what they did before, read.
- **`library.read`**: the library's changes (`onLibraryChange`, `onScanComplete`), public playlists' changes (`onPlaylistChange`, never a private one), and the songs acquisition brought in or could not (`onAcquired`, `onAcquireFailed`): what came in and what was wanted, the member who asked left out unless they said yes to `listening.read`.
- **`users.read`**: members joining, renaming and leaving (`onUserChange`), and Jams starting, changing and ending (`onJamChange`): a Jam's members named only when they said yes to `listening.read`, the others counted.
- **No permission**: the extension's own lifecycle, told to it alone; and in an app, `onVisibilityChange`, `onConnectionChange` and `onAppearanceChange`: whether the app is in front, whether the device reaches the server, and which look the app wears, nothing of what the member plays or opens.

A hook's event names a member by id, never by name; `users.read` turns an id into a name.

## 9. The API

The API is one object, `songstress`, imported from the entry the code is written for:

```ts
import { songstress } from 'songstress/server' // the server entry
import { songstress } from 'songstress/client' // the client entry
import { songstress } from 'songstress'        // code that runs in either
```

The types in this package are the reference: every member is documented where it is declared. This section is the map; the API reference (songstress.app/docs/develop/reference, a page an entry) lists every name the types declare, those this map leaves out among them.

| Namespace | Entry | Permission | What it is for |
|---|---|---|---|
| `hooks` | both, each with its own hooks | by hook (section 7) | Listening to what happens |
| `commands` | both; `execute` on the client | none | `register` a declared command's handler; from client code, `execute` one of the extension's own |
| `ui` | both | none | `ui.pages.register`, `ui.panels.register` and `ui.status.register`: the renderers of declared pages, panels and status items; `ui.notify` and `ui.refresh`; on the server, `ui.post` to its own client code (section 10, "Live") |
| `settings` | both | none | `get` a setting; `onChange`, a change to one it reads, while the entry runs (section 5, "A change is told") |
| `storage` | both | `storage` | `get`, `read` (with the revision, API 0.1.16), `patch` (a JSON Merge Patch merged into what is kept, answering the merged value; API 0.1.16), `set` (on condition with `ifRevision`, answering a `StoreWrite`), `delete`, `keys`: the extension's own small store; `storage.files`: its files (below); in client code `onChange`, a change to the member's part made elsewhere (no permission; API 0.1.16, section 10, "State") |
| `net` | both | `network`, `network.local`; the digests none | `fetch`: the only way to the network; on the server, `sha256(data)` and `hmacSha256(key, data)`: the digests a request may carry (a webhook's signature), as hex, worked out by the server (at most 1 MiB of text, 4 KiB of key, never an empty key) |
| `host` | both | none | `info`: the API version, the side, and on the client the app; `permissions` (API 0.1.17): where each permission the manifest asks for stands, in an app for the member signed in, on the server for the member named with `{ userId }` or the admin's grants alone (section 8) |
| `secrets` | server | `secrets` | `get`, `set`, `delete`: sealed credentials |
| `providers` | server | `providers` | One registry for each kind (section 11) |
| `jobs` | server | `jobs` | `register` a declared job's handler; `start` a run (below) |
| `routes` | server | `routes` | `register` a declared route's handler |
| `signIn` | server | `secrets` | `register` the declared sign-in's handler (below) |
| `library` | server; its lists and `getLyrics` on the client too | `library.read`, `listening.playlists`, `library.write`, `library.acquire` | `getSong`, `getAlbum`, `getArtist`, `getPlaylist`, `getAlbumSongs`, `getPlaylistSongs`, `search`; a playlist is read when it is public, or, with `{ userId }` and that member's yes to the extension's `listening.playlists`, when it is their own or one of the server's shared playlists every member plays (no owner: the smart playlists an admin makes). A shared smart playlist's rules choose by that member's stars, ratings and plays only when they also said yes to `listening.read` and `listening.history`; otherwise they read no member's (a playlist of the loved songs is read empty). `listSongs`, `listAlbums`, `listArtists`, `listGenres`, `listPlaylists` (pages of 1 to 100) and `getLyrics`, on either side. In one member's name (below): `setFavorite`, `setRating`, `createPlaylist`, `updatePlaylist`, `addToPlaylist`, `removeFromPlaylist`, `movePlaylistSong`, `deletePlaylist`, and `acquire` |
| `listening` | both | `listening.history`, `listening.read` | One member's `history` and `top` (their past), and what they play `now` |
| `users` | server | `users.read` | `get`, `list` |
| `player` | client | `listening.read`, `player.control` | `getState`; `play`, `pause`, `next`, `previous`, `seek`, `setVolume`, `setShuffle`, `setRepeat`, `playSongs` |
| `queue` | client | `listening.read`, `player.control` | `get`; `add`, `remove`, `move`, `clear` |

Rules that hold for every call:

- **Registration gives back a disposable.** Every `on…` and every `register` returns an object with `dispose()`, which takes the listener or handler away. Everything is disposed for the extension when it is stopped.
- **An id is one handler's at a time, the newest one's.** A second `register` of the same kind under an id still held takes the first's place, and the extension's log says so once (`commands.register takes "go" again: the newer handler answers from now on`), since the usual cause is an id written twice. Nothing of the first is kept, and its own `Disposable` then takes nothing away. Two kinds may share an id (a command and a page, a source's `search` and its `links`), an extension has one sign-in, and a hook and `settings.onChange` take every listener. Before API 0.1.18 a server refused the second with `invalid`, and an app let it take the first's place without a word. Every host is held to one table, `testdata/data/registered-twice.json`.
- **Calls to the host answer with a promise.** Registration is the exception: it is immediate. Outside Songstress (a test with no stand-in host) every call throws at once, with the code `no-host`.
- **One member at a time.** On the server one extension serves every member, so a call that concerns one of them names them: `songstress.settings.get('token', { userId })`, `songstress.storage.set(key, value, { userId })`. In an app the member is the one signed in and is never named. A member's part of the store is the part their own client code sees.
- **What is not there reads `undefined`, and a `null` is a `null`.** Nothing is there under a key never set or deleted, for a secret never kept, for a setting with neither a value nor a default, in the `value` of a command that left none, and in what a call that only does something resolves to. The reads typed `| null` answer `null` instead: `library.getSong`, `getAlbum`, `getArtist`, `getPlaylist` and `getLyrics`, `listening.now`, `storage.files.read` and `users.get`. A `null` that was kept, or that a command left, reads as `null`. A command run with no input is handed `null`; a run and a request with none have no `input` and no `body`. Before API 0.1.18 a server sent `null` for all of it: its own code read `null` where there was nothing, and an app read a `null` that was kept as `undefined`. Code that may meet one reads with `??` or compares with `== null`. Every host is held to one table, `testdata/data/missing-reads.json`.
- **Commands cross sides.** Client code may `execute` a command of the server entry and gets back the `value` its handler left: this is how the two halves of an extension talk. Server code has no `execute`: it calls its own functions. A handler may also leave an `action` for the app to carry out when a person ran the command.
- **Failure has a code.** A call that fails rejects with a `SongstressError` whose `code` is one of: `no-host` (the code is not running inside Songstress), `permission-denied`, `not-available` (this side, this app or this build cannot do it, or a required setting is empty, section 5), `limit-exceeded` (a quota, a size, a rate or a deadline), `invalid` (a wrong argument, or something that does not exist), `failed`.
- **The network is the host's.** `net.fetch` sends the request from the server, server and client code alike (client code's goes by way of its server, eight requests at once for every extension and member together, at most two of them one extension's: one past them waits its turn within its own deadline, its wait counted, and one whose deadline is met first says `no answer in time`; before API 0.1.17 it waited five seconds at most), and answers within the host's limits: 30 seconds unless `timeoutMs` or the call's own deadline is sooner, ten redirects, and an answer's body of at most 2.5 MiB. Both refusals are `limit-exceeded`: a request with no answer in time says `no answer in time`, and an answer too large says it is larger than its limit. The headers are sent as given. Each request carries `User-Agent: songstress-extension/<API version>` (the version `host.info()` gives) unless it names its own: a service that asks a client to say who it is (an app's name, its version and a way to reach its author) gets the extension's `User-Agent` as written. An answer's header names come back in lowercase, the values of a repeated header joined with `, `. A request that names its own `accept-encoding` gets the body as the source sent it, still packed (its `content-encoding` says how), and the 2.5 MiB counts the packed bytes; any other answer comes unpacked, and is counted unpacked.
- **The player is asked, not commanded.** `player` and `queue` requests are carried out as a tap on the app's own controls would be. `play`, `pause`, `next`, `previous` and `seek` act on what is playing on this device at any time, once the member said yes to it: that is what `player.control` means (a sleep timer pauses, a remote skips); so do `setVolume`, `setShuffle`, `setRepeat` and `queue.add`. What replaces or reorders what plays needs a person's press: `player.playSongs`, `queue.remove`, `move` and `clear` go when the person pressed something of the extension's in this app in the last five seconds (a button, a menu, a control of its tree, its canvas, a command they ran, the answer to its question), and one press covers one `playSongs` or `ui.navigate` and ten other asks, then it is spent. Only the command a person ran is a press: the next one a command's answer runs (an `invoke`) rides what is left of it. A hook, a timer, a message or a job is never a press. `playSongs` also goes with no press when the queue holds no song, never over a paused song nor a queue played to its end: to start music after one ended, `queue.add(ids)` then `player.next()`, the queue kept before them. Otherwise it is `not-available` and nothing changes. Taking from the queue and moving in it touch only what is still to come: the playing song's place, or a `songId` that is not the song at the place named, is `invalid`, and `queue.clear` takes what comes after the song playing, which plays on. The queue's places (`QueueState`) are in the order it plays, shuffled or not. In a Jam, or while this app follows another device, every ask of the player and the queue needs that press, and so does a start (`play`, `next`, `previous`, `seek`, `playSongs`) while another of the member's devices plays; while this app follows another device, `playSongs` and the queue's edits are not this device's at all (`not-available`). The player's changes are five a second at most (the volume twenty); more answer `limit-exceeded`. `queue.add` with no press takes 500 songs a minute, counted whole, and, a press or none, never takes the queue past 2,000 songs still to come (`limit-exceeded`); Right after a press, an add goes uncounted by spending one of the press's ten other asks. `player.getState` and `queue.get` take 64 at once together (a page of components mounting), then ten a second.
- **In a member's name.** The server entry's writes and asks (`library.set…`, the playlist changes, `acquire`) act as that member would in the app, through the same rules: their own playlists only (never a smart one, never another member's, an admin's included), their daily limit for songs asked for, at most 200 songs or marks a call and 60 changes a minute for each member. An extension's asks for songs also have a limit of their own, whatever the member's daily limit is and for an admin too: two asks a minute and a hundred songs a day in one member's name; a title, an artist and an album are one line of at most 300 characters, and an ISRC and a MusicBrainz id must have their shapes. Every read is counted: a member's own (their history, top lists, what they play now, their playlists, a page in their order) 300 a minute, and pages of the catalogue, lyrics and the extension's own files read or listed (`storage.files.read` and `list`, server code's and client code's alike) 300 a minute together for each member (or server code naming none); past either, `limit-exceeded`. Each count is of the minute before the call. Each needs the admin's grant and that member's own yes to `library.write` (or `library.acquire`). What changed is told in that member's Activity, one line for the extension's changes of one kind in a minute, whatever playlists they touch ("Added 40 songs to 3 playlists"), counting what changed: a song marked twice is one song. A rating names what it rates by its kind (`{ type, id }`); an id of another kind is `invalid`. Deleting a playlist that follows a source counts toward the member's day of playlist actions, as it does in the app; past it, `limit-exceeded`.

`songstress/manifest` is apart from all this. It needs no host: it is the manifest's schema, its types and its validator, for tools.

### What is limited, and why

A limit is here because it keeps one of these. One that keeps none of them is not a limit of this specification, and goes when it is found (API 0.1.18 widened those that had kept none; CHANGELOG.md lists each).

| What it keeps | The limits |
|---|---|
| A member's privacy and their say | What an ask names (section 8: up to 20 hosts and 20 devices, since a person reads each), a member's yes, the press rule, ten notices an hour, the lengths of the words and the lists a person meets in the app (ten items in a menu, ten panels, five sidebar entries, two status items, four overlays, two buttons on a notice) |
| The music, and the member's library | The player's pace, 500 songs added a minute with no press and 2,000 still to come, 200 songs and 60 changes a minute in a member's name, two asks a minute and a hundred songs a day, two of client code's reads waiting at once |
| The server, which everyone on it shares | A call's memory and time, two instances and what each has registered, three crashes in five minutes, requests, reads and writes a minute, one job's run at a time and 500 waiting, the store's 10,000 keys and 8 MiB, a file part's room, the sizes that cross into the code whole (an answer's 2.5 MiB, a route's 1 MiB, a file's 1 MiB), the archive's 32 MiB and 64 MiB unpacked |
| The app, and its frame rate | A tree's `UI_CAPS`, 16 mounts and 30 trees a second, a view's `VIEW_CAPS`, six overlays on the screen, an image's 4,096 pixels a side (the largest an older phone draws), 500 messages and 8 MiB a second from client code |
| A mistake that nobody would see | The manifest's rules that refuse what could never work or would mislead a person (section 13), and those that only a listing is held to |

### The store

`storage` keeps JSON values under text keys and `secrets` keeps texts, sealed, both in the parts files are kept in: the extension's own, and each member's. A key is 1 to 256 bytes of UTF-8, and a value takes 256 KiB at most as JSON. An extension's parts hold 10,000 keys and 8 MiB together, keys, values and secrets counted. What client code writes, always to its own member's part, is held closer, so that no app fills the room the server entry needs: 1,000 keys and 1 MiB in that part, and half of the whole (5,000 keys, 4 MiB) in the members' parts together. The server entry's writes to a member's part are held to the whole alone. A write past a cap is `limit-exceeded`, says which it met and changes nothing; one that makes the store no larger, a smaller value under a key already kept, is always taken. A key for each song soon comes to thousands, where one key that holds a list, or a map of them, is one. Every host, `songstress/testing`'s too, is held to one table, `testdata/data/storage-caps.json`.

### Files

`storage.files` keeps an extension's files beside its store, under the same `storage` permission and in the same parts: each member's, which is the part their client code sees and their uploads go to, and the extension's own. On the server each call names its part as a surface's state is named (`SurfaceAudience`): `{ userId }` for a member's, `{ everyone: true }` for the extension's own, whose images every member who sees the install may be shown; a call that names neither, or an empty member, is `invalid`. Client code names none: its part is the member's. Each part holds 64 MiB, 200 files and 268 megapixels of images (sixteen of 4096 by 4096); an extension's parts together hold 512 MiB at most. Code writes and deletes 300 files a minute in one part at most. An upload keeps every file it was given or, when one is refused, none. `list(prefix?)`, `read(name)` (a file's bytes, at most 1 MiB: the text of JSON and text, an image in base64), `write(name, content)` (at most 512 KiB from code) and `delete(name)`.

A name is 1 to 128 of a-z, 0-9, `.`, `_`, `-` and `/`, in up to three folders, and its ending says what the file is (`storedFileType`): `.png`, `.jpg`, `.jpeg`, `.webp` an image, `.json` JSON, `.txt`, `.csv`, `.m3u`, `.m3u8`, `.lrc`, `.xspf` text. A file is what its name says or it is refused (`invalid`): an image's first bytes are that image (never SVG, at most 4096 pixels a side), JSON parses, text is UTF-8 with no NUL.

An image among the files is an image source, `{ "file": "pets/prince.webp" }`, and a sprite's (`SpriteBlock.source`): the viewing member's own part is looked in first, then the extension's. The server serves it only to that member, with their media token, never to someone who knows its digest; anything else, or a file that is not there, is drawn as an empty frame. A canvas cannot draw one (its code never holds the bytes): a member's own picture plays as a sprite. The `upload` action (section 10) is how a person gives an extension a file.

`songstress/testing`'s mock host holds files to these rules, the player to section 9's, and its `library` to a member's own yes; from API 0.1.18 it answers the server's reads of one item, a search and the members (`users`) from the seeded library as the server does, and its lists keep every filter and order a list takes; it is held to the same tables as the apps and the server (`testdata/data/`: `files.json`, `player-state.json`, `places.json`, `events.json`, and from API 0.1.17 `permissions.json`, where each permission stands for the grants it is given as `granted` and a member's yeses, and from 0.1.18 `required-settings.json`, what a required setting holds back while it is empty, and `job-starts.json`, which run answers a `jobs.start`). What Songstress would not run for want of a required setting, the mock refuses with an error that names the setting to give (`createMockHost({ settings })`, `host.setSetting`): `emit`, `run`, `render`, `mount`, `runJob`, `request` and a provider's methods throw. `host.upload(command, files, { folder })` carries out an upload as an app does, and `host.press()` stands in for a person's press.

### Helpers

`songstress/server` also exports helpers: functions of the SDK's own, which run in the extension and reach Songstress only through the API's members (`net.fetch` under `network`, `storage`, `providers.*.register`), so they need no permission those members do not. They stand in for what the server's sandbox lacks (`URL`, `atob`, `TextDecoder`, zlib) and for what every provider writes again. They are part of the API's surface and follow its version (section 14).

- **Reaching a source.** `fetchResponse(url, init)` is `net.fetch` tried a second time, 300 ms later, when the call failed with the code `failed` or without a code (no answer), or the source answered a 5xx. A 429 throws a `ProviderFailure` `rate-limited` with `retryAfterS` from its `Retry-After` (seconds, or a date), and is not tried again; two tries without an answer, or two 5xx, throw `unavailable`, whose message names the source's host and never its address, its query or an error's words; a refusal of the host's own (any other code, a deadline's `limit-exceeded` too: the call's time is spent) is thrown as it comes; any other status is answered. `fetchText` answers a 2xx's body and throws an `HttpStatusError` (its `status` and `url`) for any other status. `fetchJson` sends `accept: application/json` unless the request names an `accept` in any case, and throws `unavailable` for a body that is not JSON. `nullIfMissing(load, statuses)` answers `null` for an `HttpStatusError` of 404 or 410, or of the statuses given. `findInAnswer(url, find, init)` hands `find` the text of a 2xx answer; when the host refuses that answer as too large (a `limit-exceeded` that is not a deadline's), it asks again with `accept-encoding: gzip` in place of any the request named and `responseEncoding: 'base64'`, and hands `find` the unpacked text a block at a time, one character a byte, each block with the last 2048 characters of the one before, until `find` answers something other than `null`. A packed answer that does not unpack throws `unavailable`.
- **A value kept a while.** `new KeptValue(key)` keeps `{ value, until }` (`until` in milliseconds since 1970) in memory and under `key` in the extension's store: `get()` answers the value until `until`, else `null`; `set(value, until)` and `delete()` change both; `getOr(fetch)` answers the value or else what `fetch` brings, kept until the `until` it gives, and calls made while one `fetch` runs share it. A store that refuses (no `storage` permission) is passed over: the value is kept in memory only.
- **The one result that is the song.** `matchScore(wanted, offered)` is from 0 to 100. When both carry an ISRC it is 100 for the same one (in any case) and 0 for two different ones. Otherwise the title's likeness counts 50, the artist's 30, and the length's 20 when both have one (whole within 2 seconds, falling to nothing at 30 seconds off), else the album's 20 when both have one, else 10. Names are compared folded (`foldText`: NFKD, marks removed, lowercase, every run of anything but letters and digits one space, NFC): two that fold the same are alike 1, one held whole in the other 0.9, any other 1 less their edit distance over the longer one's length, and nothing past 300 characters. `bestMatch(wanted, candidates, read, min)` answers the first of the candidates that score highest, when that score is at least `min` (65 unless given), else `null`.
- **A catalogue.** `registerCatalog(id, catalog)` registers, under `id`, the `search` provider; a `lookup` provider with whichever of `track`, `album`, `artist` and `playlist` the catalogue has, and none when it has none of them; and a `links` provider when it has `resolve`. Each method is called on the catalogue itself. It answers one disposable that takes all of them back.
- **Text, addresses and bytes.** `htmlToText` (comments and tags out, `<br>` a space, references read, spaces closed up) and `unescapeHtml` (numeric references, and `&amp;`, `&lt;`, `&gt;`, `&quot;`, `&apos;`, `&nbsp;` as a space; any other name kept). `parseUrl` reads an absolute http or https address and nothing else, none with a user or a password; `urlParam` answers the first parameter of the name, decoded, or `""`; `resolveUrl` resolves a reference against an address as a browser does; `queryString` writes each parameter encoded and leaves out `undefined` and `""`. `base64Bytes` reads either alphabet, its padding optional, past anything else; `utf8Text` reads UTF-8, U+FFFD for what is not; `base64Text` is the two together; `gunzip` unpacks one gzip member of at most 24 MiB, without checking its CRC.

### Jobs

A job runs in slices. Each run is one call of its handler, which has 28 seconds (a little inside the host's 30-second deadline): it does part of the work, keeps its place in `storage`, and calls `run.again(after?)` to have the job run again once this run ends well, with the same input and for the same member, after `after` (a number and `s`, `m` or `h`, a day at most; at once when left out). A chain that never waits yields: after three slices in a row that went on at once, the next waits as long as the last one ran, so long work shares the server with everything else; the extension host also runs below the server's own priority. A run that throws, or that a person cancels in Activity, is not run again; a cancel lets the slice under way finish. `run.progress(done, total?, note?)` tells Activity how far the run is.

`jobs.start(id, input?, options?)` queues a run, `input` (JSON, 8 KiB at most: it is kept in the run's row in Activity, and more goes in the store with its key as the input) handed to it as `run.input`, and resolves to the run's id. `options.after` waits first (a number and `s`, `m`, `h` or `d`, 366 days at most); `options.userId` names the member who asked: the run is theirs in Activity, which tells it in their timeline, and its handler is told `run.userId`. A run queued by the job's own schedule, or by code without a member, is the server's background work: Activity shows it while it runs, and in its timeline only when it fails.

A start that asks what an open run of the job (one that waits or runs) was asked already is that run: the same input (the same JSON, a key's place in an object saying nothing, and `null` none) for the same member, or both for nobody. Its id is the answer, and nothing more is queued; one that waits still runs at the sooner of the two times. Any other start is a run of its own, however many of the job wait, up to 500 waiting runs of one extension: a start that would queue one more is `limit-exceeded` (from API 0.1.18: a server before it answered every start of a job with the job's one open run, whatever input and member the start named). `testdata/data/job-starts.json` holds each case.

One run at a time for each extension, a few at once on the server. A job's own schedule asks with no input, for nobody, and goes by those runs alone: it queues none while one of them is open or goes on (`run.again`), and a run for a member, one with an input, and one that waits for the `after` its start gave hold it back neither in time nor by failing. A job that fails on its schedule runs later and later, and after ten failures in a row no longer runs by itself until a run of it succeeds, or an admin switches the extension off and on: the admins are told. Runs waiting outlive a restart of the server, and a run that the server, the extension host or a change of the extension (section 1) stopped mid-way runs again, with no failure counted; a run of an extension whose code failed to load, or was stopped, ends skipped. While a required setting is empty (section 5) the schedule queues nothing and a run already queued waits, one for a member while that member's own is empty; neither holds back the extension's other runs. A job by the clock (`at`) whose time of day passed before the extension was switched back on, before its last required setting was filled in, or before an update added the job, waits for its next. While a slice runs, the extension has room for one more instance of its code, so its pages, routes and providers are not kept waiting behind a slice and a listener. `options` and `run.again` came with API 0.1.11: `"songstress": "^0.1.11"`.

### Signing in

The admin starts a declared sign-in (section 5) in Songstress, signs in on the service's own page, and is sent back. The server entry registers the one handler that does the service's part:

```ts
import { ProviderFailure, songstress } from 'songstress/server'

const service = 'https://tunelog.example/oauth'

songstress.signIn.register({
  // Where the admin signs in. The service sends them back to redirectUrl, with state as it was.
  start({ redirectUrl, state }) {
    const back = `redirect_uri=${encodeURIComponent(redirectUrl)}&state=${encodeURIComponent(state)}`
    return { url: `${service}/authorize?response_type=code&client_id=songstress&${back}` }
  },
  // What came back, traded for the account's token, which stays in secrets.
  async finish({ url, redirectUrl }) {
    const code = /[?&]code=([^&#]+)/.exec(url)?.[1]
    if (!code) throw new ProviderFailure('sign-in-required', { message: 'Tunelog sent no code back.' })
    const body = `grant_type=authorization_code&code=${code}&redirect_uri=${encodeURIComponent(redirectUrl)}`
    const headers = { 'content-type': 'application/x-www-form-urlencoded' }
    const answer = await songstress.net.fetch(`${service}/token`, { method: 'POST', headers, body })
    if (answer.status !== 200) throw new ProviderFailure('unavailable')
    const { token, name } = JSON.parse(answer.body)
    await songstress.secrets.set('token', token)
    return { account: name }
  },
  async signOut() {
    await songstress.secrets.delete('token')
  },
})
```

- **`start`** is handed `redirectUrl`, this server's own address for coming back (the redirect address to register with the service), and `state`, a one-time value the service must hand back unchanged. It answers the `url` of the service's page: an http or https address, with both in it as the service asks for them. What `finish` will need (a code verifier) goes in `songstress.secrets`: another instance of the entry may run it.
- **`finish`** is handed the `url` the admin came back on, whole, with what the service added to it, and `redirectUrl` again for a service that asks for it twice. It keeps the account's tokens with `songstress.secrets` and answers the `account`: the name the admin reads beside "Signed in as".
- **`signOut`** is optional. It forgets the tokens, and tells the service when it has a way to. Songstress forgets the account whether it runs, fails or is not there.

**Each member's own account.** A sign-in of scope `user` is the same two halves, started by each member for themselves from their own page of the extension (Settings › Extensions; an admin signs in there too, as a member). `start`, `finish` and `signOut` are each handed that member's `userId`, and the handler keeps what it is given as theirs:

```ts
  async finish({ url, redirectUrl, userId }) {
    // … the code traded for a token, as above
    await songstress.secrets.set('token', token, { userId })
    return { account: name }
  },
  async signOut({ userId }) {
    await songstress.secrets.delete('token', { userId })
  },
```

Each member has a sign-in of their own: one starting, finishing or signing out never touches another's, and no admin signs a member in or out. The extension's other code reads a member's token with the same `{ userId }` (a `scrobble` provider is handed the member it reports for), and throws `sign-in-required` for a member who has none.

Songstress finishes only the sign-in whose `state` came back, once, within ten minutes of its start, and keeps the account's name and nothing else: no token reaches it or an app. A server with no public address set cannot be sent back to, and refuses the start. Where the service's page cannot reach the server all the same, the admin pastes the address they landed on, and `finish` is handed that. A half that cannot be done throws a `ProviderFailure` (section 11); the admin is told the sign-in did not go through, and the reason is in the extension's log. An extension's other code reads the tokens where the handler kept them, and throws `sign-in-required` while there are none.

## 10. Declared interface

An extension's interface fits Songstress because Songstress draws it. As in VS Code, an extension says what it means: a page, a list, a tree, a choice to make, a notice, a status in the player. Each app draws it with its own controls in its own places: the web and desktop apps in their own design, the phones natively. What it says is JSON. What happens on a tap is JSON too: an action, which the app carries out. An extension never sets a colour, never reaches the app's own screens, and never shows anything without its mark.

This section has the places (where), the components (what), the actions (what a tap does, and what it asks), conditions (when), how an extension has its interface drawn again, and how its code writes all of it as components in JSX.

### Places

| Place | Declared in | Web and desktop | Phones | Drawn from |
|---|---|---|---|---|
| A page | `pages` | The main area, and an entry in the sidebar with `sidebar`, in its "Extensions" section, the last (below System for an admin, below Library for a member; last in the collapsed rail too) | A page of its own, and an entry in the Library tab's "Extensions" group with `sidebar` | Its renderer's screen |
| A sheet | A `navigate` action with `present: "sheet"` | A page over the screen it came from | A sheet | The page's renderer |
| A panel | `panels` | A section of Songstress's own screen, at its `location` | The same, but in the player: a phone draws no `now-playing` panel | Its renderer's blocks |
| A status item | `status` | The player bar | None: the phones draw no status items | Its renderer's status |
| A menu item | `menus` | The menu at its location | One "Extensions" submenu in that menu | A declared command |
| The settings form | `settings`, `menus["settings/actions"]` | The extension's page in Manage, Extensions, and each member's own in Settings, Extensions | The extension's page in Settings, Extensions, and each listener's own, from Settings, Privacy or This phone | The manifest |
| A notice | A `notify` action, `songstress.ui.notify` | Over the app, until it is closed | The same; one your code tells unasked waits while the player is open | The notice |
| A view | `views` | A tab of the browser (web), the system's browser (desktop); with `inApp`, a page of the app | The in-app browser | The extension's own HTML |
| A sidebar entry | `sidebar`, and `sidebar` on a page or a view, `menus.sidebar` | The sidebar's "Extensions" section, with a badge | The Library tab's "Extensions" group, with a badge | The manifest; its badge set by code |
| An overlay | `overlays` | A box above the pages, placed by the person | None: the phones draw no overlays | Its renderer's blocks, or an in-app view |

A renderer is a function its entry registers under the declared id, in the entry the manifest names in `render`: `songstress.ui.pages.register(id, render)`, `songstress.ui.panels.register(id, render)`, `songstress.ui.status.register(id, render)`, `songstress.ui.overlays.register(id, render)`. It is told who is looking, in which app (`client`), and what the screen shows. An album's or an artist's page hands its panel the album or the artist whole when the extension is granted `library.read`, and nothing of it otherwise. A playlist's page hands its panel the playlist, whole or by its `{ id }` alone, as section 5's `panels` says (a server before API 0.1.18 hands nothing of it without `library.read`). The song playing, in a `now-playing` panel's, a status item's and an overlay's context, is what the member plays: it is there only with `listening.read` and that member's yes, and never while they listen privately. One table holds every renderer to this, `testdata/data/contexts.json`. What a menu hands its command is in section 5, `menus`.

### Screens

What a whole page is:

| `type` | What it is |
|---|---|
| `list` | Sections of rows, with an optional search field, an empty state and more rows on demand |
| `grid` | Sections of cards, with the same |
| `tree` | Nodes that hold nodes: folders, groups, anything that holds more of itself; with an optional search field and an empty state |
| `detail` | Blocks, read from top to bottom |
| `form` | Sections of fields and one button that hands them to a command |

**Trees.** A `tree` holds `nodes`: each a `node` of the extension's own (a row with a title, a subtitle, an icon or an image, a badge, an action on a tap and a menu) or a library `song`. A node holds what is under it in one of two ways: its `children`, given now, or `expandable`, which says it has some and is asked for them when the person opens it: the page is rendered again with the node's id in `RenderContext.node`, and the answer's `nodes` are what is under it. `children` that are an empty list are none given (API 0.1.17): an `expandable` node with `children: []`, as a `TreeItem` whose children draw nothing is, still opens, and every reader (the server's and the apps') reads it so; an older app reads it as a node with nothing under it. The web and desktop apps open a node in place, under it (`open` opens it at first). The phones open a node that holds others as a page of its own, titled with the node's title, as Files does.

**Rows and cards.** `row` and `card` are the extension's own: a title, a subtitle, an icon or an image, an action on a tap, a menu. A row's title and its subtitle take two lines each at most, a card's one line each; what is longer is cut. `song`, `album`, `artist` and `playlist` are Songstress's own, named by library id and drawn exactly as Songstress draws them elsewhere, with their own menus and their own behaviour. Each row and card of the extension's own, each tree `node` and each row of a `table` has an `id`, a text unique in its list: one with none (or an empty one, or a number) is drawn by no app, every reader leaving it out and keeping the rows around it, the server's and an older app's alike. Its place in the list cannot stand in for it, since the id is what its action, its menu and a test name it by, and what keeps it itself when the list is sorted again. The SDK's log says so (API 0.1.17), a line for each list that holds one, once a list for each target: which list (its title or its key), which rows (their places and titles), and to give each an id.

**Blocks**, what a `detail` page, a section and a panel are built from: `stack`, `section`, `text`, `icon`, `image`, `badge`, `progress`, `banner`, `divider`, `spacer`, `collapsible`, `button`, `menu`, `shelf`, and the four library types above.

**Blocks of vocabulary 3** (API 0.1.12; an app that draws version 2 shows each as "needs a newer app", and the blocks around it as usual):

| Kind | Blocks |
|---|---|
| Layout | `grid` (blocks in 2 to 6 columns, or as many as fit: `"auto"`), `box` (a surface around blocks: `plain`, the app's `card`, or a quiet `inset`; a card is never drawn inside a card), `tabs` (two to six groups of blocks under a switcher) |
| What shows | `prose` (paragraphs in the manifest's prose format), `sprite` (one row of an image of frames, played: "wave once, then idle" is a row that does not `loop` and goes on to `then`), `cover` (the cover of something in the library), `empty` (the app's "nothing here"), `skeleton` (the app's placeholder while something loads: `text`, `row`, `card` or `image`) |
| Controls | `icon-button`, `switch`, `checkbox`, `slider`, `select`, `segmented`, `text-field`, `search-field`, `date-picker`: each shows its `value` and tells `onChange` (a text field also `onSubmit`) |
| Collections | `list` (rows as a block), `table` (rows of cells under one to eight columns; a cell is `text`, a `badge`, a `progress` or a `time`, an instant the app writes in the person's own language and zone; on a phone each row is a settings row), `tree` (nodes as a block, telling `onExpand`; a node's `open` is how it stands at first, and the app keeps what the person opens and closes), a `card` among blocks |
| The library | `play-button` (the app's own Play, for songs, an album, an artist or a playlist) |

Every block may also say its `key` (its name among its siblings, so it keeps its place and what the person typed when the blocks around it change), `grow` (in a horizontal stack, it takes the room left over) and `width` (`fill` its parent, or `hug` what it holds). A `text-field`, a `slider` and a `search-field` need no `grow`: in a horizontal stack each takes the room left beside what stands there, is never narrower than a thumb can use, and goes to a line of its own where the stack wraps and too little is left (a slider's track is no longer than Settings has one). Room is said in six steps (`Space`: `none`, `xsmall`, `small`, `medium`, `large`, `xlarge`) and a button's weight in four (`Emphasis`: `primary`, `secondary`, `quiet`, `danger`), never in pixels. Vocabulary 2's nodes gain what the rest needed: a stack's `gap` and `padding` in those steps, `align: "stretch"`, `justify` and `wrap`; a text's `label` and `code` styles (`code` keeps its spaces and line ends as written; the web and the desktop scroll a long line sideways in the text's own width, a phone wraps it) and its `lines`; an icon's `size`; a progress drawn as a `ring`; a button's `emphasis` and `busy`; a collapsible's `onChange` (with it, `open` is what the extension says); a row's and a node's `leading` and `trailing` part, `key` and `disabled`. An image may be one of the package's own, `{ "asset": "<path>" }`, and a sprite always is.

On the server a control's handler is an action. When `onChange`, `onSubmit`, a tab's `onSelect` or `onExpand` is an `invoke`, the command is run with the value the person chose in its input, as `input.value` (an `input` that is an object gains it, any other becomes `{ value }`); a `confirm` around an `invoke` hands it on. Any other action runs as written. `withValue` in `songstress/ui/reader` is that rule, as every app carries it out.

**Fields**, what a `form` holds: `text-field`, `switch`, `checkbox`, `slider`, `picker`, `date-picker`. The app keeps what is typed until the form is submitted; the command then receives the values by field name.

A slider's `minimum`, `maximum`, `step` and `value`, as a block or a field, are each a number a 32-bit float carries, since both phones hand them to the system as one: a number past that is no number (a block without its `value`, or a slider without a bound, is left out), bounds a float makes one leave the slider out, and a step a float makes nothing is dropped. A slider is never refused for its count of steps (a seek over a song's milliseconds is honest): an app draws a tick for each step only when there are at most 100. A step longer than the range is dropped. A slider with no step, or whose step was dropped, moves by one the app picks: a hundredth of its range rounded down to a power of ten, never more than 1 (0 to 1 moves by 0.01, 0 to 10 by 0.1, 0 to 100 and wider by 1), and the app draws no ticks for it. Every slider shows its value in as many decimals as its step and its minimum need.

A day (a `date-picker`'s `value`, `minimum` and `maximum`, as a block or a field) is `YYYY-MM-DD` on a real day of the calendar: `2026-02-30` or `9999-99-99` is left out. A `time` cell's `at` is RFC 3339 with its zone, as `Date.prototype.toISOString` writes it (the seconds, and their thousandths, may be left out), on a real day, the hour `00` to `23`; anything else is an empty text cell. Every reader holds both to that one rule by arithmetic, never by an engine's own reading of a date, so one tree shows the same days in every app.

### Actions

What a tap does:

| `type` | What it does |
|---|---|
| `invoke` | Runs one of the extension's commands |
| `navigate` | Opens one of the extension's pages or views, or Songstress's page for something in the library; as a page or as a sheet. From API 0.1.17 also the extension's own place in Songstress's pages: `{ extension: 'settings' }`, the member's page of it in Settings (their settings, this device's, their sign-in); `{ extension: 'privacy' }` (API 0.1.18), Settings › Privacy at what the extension asks of them, where they say yes or take it back (section 8); and `{ extension: 'manage' }`, the admin's page in Manage, Extensions (its grants, the server's settings, its log), which opens nothing for a member. It opens the page and answers nothing for the person. Each app opens them its own way (the web's sidebar, a phone's Settings tab); an older app does nothing, as with any action it cannot read. From API 0.1.18 also Songstress's own page of what one of the extension's sources finds, `{ catalog: 'album', source, id }` ("A shelf", below) |
| `play` | Plays library songs now, as a tap on a song does |
| `queue` | Adds library songs to the queue, at its end or next |
| `openUrl` | Opens an http or https address in the browser |
| `copy` | Copies text |
| `share` | Opens the device's share sheet |
| `toast` | Shows a short message that goes away by itself |
| `notify` | Shows a notice that stays until it is closed, with up to two buttons |
| `confirm` | Asks first, then carries out another action |
| `pick` | Asks the person to choose, then hands their choice to a command |
| `input` | Asks the person for a line of text, then hands it to a command |
| `upload` | Asks the person for a file of their device, keeps it in the extension's files, then hands its name to a command |
| `refresh` | Renders the page, panel or status item it came from again |

**A shelf** (API 0.1.18). A page or a panel that shows what a service has ("New on your server") leads to Songstress's own page of it: `{ type: 'navigate', to: { catalog: 'album', source: 'tunes', id } }`, or `'artist'` or `'playlist'`. It is the page Search opens for a result: an album or a playlist with its songs and Add to Library, an artist to follow with their releases. `source` is the id of one of the extension's own `contributes.providers.lookup` whose `types` hold that kind, and `id` what its lookup is handed (200 characters at most). A server leaves out a tap that names any other source, so no extension opens another's pages, and the mock host fails the test that uses one. `present` says nothing here. While nothing asks the source, since no admin has allowed the extension's `providers` yet, the page says so and who can change it, and reads by itself once one has. An older app does nothing on the tap.

A command answers with an action for the app to carry out (`CommandOutcome.action`), so an extension leads a person through steps that each run on its own: a pick hands its answer to a command, which answers with an input, whose answer goes to another command, which answers with a notice.

**After a command, its page is drawn again** (API 0.1.17). A page, a panel, a status item or an overlay that the server entry renders is rendered again once a command run from it ends: a press, a choice or a submit that ran an `invoke`, with the commands what it answered led to (a question's answer). The end of the command is the event; nothing waits on a clock. It is rendered once, when all of it is done, whatever the command answered (nothing, a `toast`, a notice, a failure), unless it opened another page or a sheet (a `navigate`), which leaves the page behind as it was, or answered a `refresh`, which renders it. A command a notice's button runs is not run from the page (Notices, below). A text field's letters and a slider's moves run their command and render nothing more: the control keeps the person's value. What a target's client code draws is drawn by its own state, and is not rendered again for it. A redraw keeps what every redraw keeps: the place on the page and what was typed. So a command that changes what its page shows needs no `refresh` and no `ui.refresh`. An app older than API 0.1.17 draws the page again only on a `refresh`. Each app that follows this rule says so in `client.capabilities.redraws` (section 6), which the command's context holds, and an older one leaves it out, so one line serves an older app: `if (!context.client?.capabilities.redraws) await songstress.ui.refresh({ page: 'recent' }, { userId: context.userId })`. Where an admin limits a member's calls to the extensions a minute, the redraw is one of them: refused, the page keeps what it showed. While an app of 0.1.18 cannot reach the server (State, below), a target the server entry renders keeps its last answer and is asked nothing: a command that cannot be sent is said to have failed and told the control nothing, so it shows the target's value again at once, not the person's; a client command runs, its stored changes kept on the device. Once the app reaches the server again and has sent what waited there, each such target showing is rendered again, once: the return is the event, and what it draws is the server's after those changes, never before.

### Asking

`pick`, `input` and `confirm` ask the person something in Songstress's own way, then carry on with their answer. Nothing runs when the person closes what was asked.

- **`pick`**, Songstress's picker: a `title`, the `items` to choose from (each an `id` and a `title`, and optionally a `subtitle`, an `icon` or an `image`), a search field over them with an optional `placeholder`, and `many` for a choice of several (`picked` marks those chosen at first). Then the `command` runs with the action's `input`, and `CommandContext.answer` holds the `id` chosen, or the ids for a pick of several. Up to 100 items: a pick of more is no action at all. On the web and the desktop it is a dialog with its search field on top, as a command palette is; on a phone, a sheet.
- **`input`**, one field: a `title`, a `prompt` under it, a `placeholder`, the `value` it holds at first, `multiline`, a `maxLength` (up to 2000), `required` (it is not sent empty), and `submit`, the word on its button. Then the `command` runs with `input`, and `answer` is the text. Never a password: a secret is a setting.
- **`confirm`** asks yes or no, then carries out its `action`.
- **`upload`**, the system's file picker: what it `accept`s (`image`, `json`, `text`, at least one), an optional `title`, a `folder` (up to three parts of a name, `uploadFolder`), and `many` for up to four files. The app reads each file the person picks and keeps it in that person's part of the extension's files as `folder` and the file's own name, cleaned (one of that name is replaced; one that is not what its name says is refused, and nothing runs). Then the `command` runs with `input`, `answer` holds the names kept and `CommandContext.files` what was kept. The extension's code never holds the bytes, so the bridge's size is no limit: a file of up to 8 MiB, within the part's 64 MiB. It needs the permission `storage`.

The command's `CommandContext.source` says which asked: `pick`, `input` or `upload`. A question may lead to one more question and no further: a confirm, a pick, an input, an upload and a notice each count as one, and a third in a row is no action at all.

### Notices

A `toast` is a short message that goes away by itself: "Copied". A notice is what an extension has to tell, that stays until the person closes it: a `title`, a `message`, a `tone` (`info`, `success`, `warning` or `danger`; left out, `info`), and up to two `buttons`, each a `title` and an `action`. The app shows it with the extension's name.

```ts
return { action: { type: 'notify', title: 'Import finished', message: '1,204 plays came in.', tone: 'success',
  buttons: [{ title: 'Open', action: { type: 'navigate', to: { page: 'recent' } } }] } }
```

A notice's button does not draw the page that raised it again: a notice is not a target and may outlive the page, so the command its button runs asks for what it changed itself, `await songstress.ui.refresh({ page: 'recent' }, { userId: context.userId })`.

Several may wait to be closed. The newest shows first, a toast that comes meanwhile takes none of them away, and an app keeps the five newest.

A notice is an action, so a tap or a command's answer shows one. Code may also tell one without being asked, while the member has an app open, with `songstress.ui.notify(notice)`: the server entry names the member (`songstress.ui.notify(notice, { userId })`) and every app they have open shows it; client code shows it in its own app. Nothing is kept for an app that is closed, so what must not be missed belongs on a page. At most ten an hour for one member: more reject with `limit-exceeded`. An app may let a person silence an extension's notices.

### Status items

Only the web and the desktop apps draw status items, in their player bar. While the bar follows another device it is that device's remote control, and draws none. The phones draw none. **A phone's player is Songstress's own, whatever is installed**: it shows no status item, no `now-playing` panel and no overlay, so a phone asks no renderer for one and draws none set from code. A command picked in its song menu runs, and its answer shows; a notice told unasked shows once the player is closed. To show something on a phone, use a panel on Home or on an album's, an artist's or a playlist's page, a page of your own, or a notice.

A status item (section 5) is rendered for the song playing: when the player shows it, when the song changes, and when it is refreshed. The song is what the member plays, so its renderer is told it (`StatusContext.song`) only when the extension holds `listening.read` and that member said yes to it, and never while they listen privately; with `library.read` alone the item still draws, with no song. The same holds for an overlay's context and a now-playing panel's, whether server or client code renders; a panel on an album's, an artist's or a playlist's page is told the page with `library.read`, as before. API 0.1.14 tightened this: from 0.1.4 a status item was told the song with `library.read` alone. Its renderer answers what it shows, or `null` to show nothing now:

| Field | What it holds |
|---|---|
| `text` | A few words, up to 24 characters. Left out, the icon alone, which the declared `title` names for people who do not see it |
| `icon` | From Songstress's icon set |
| `sprite` | A sprite of the package's own, drawn in the icon's place at the icon's size (API 0.1.13; an older app draws `icon`) |
| `tone` | Its colour, by meaning |
| `tooltip` | A line more, shown on hover or a long press |
| `progress` | From 0 to 1: how far some work of the extension's is |
| `busy` | Work is going on, with no telling how far |
| `action` | What a tap does |

The web and the desktop show as many status items as the player bar has room for, in the order of the extensions' names; the rest are a tap away under the player bar's "More from extensions". An item with nothing to show takes no place in either: the next one that has something does, and it takes its own the moment it has. The full-screen player shows none, on any device: beside its song it is Songstress's own, whatever is installed.

### Live

What an extension draws is rendered when it is shown. It is rendered again when the person pulls to refresh, when a `refresh` action asks, once a command run from what the server entry renders ends (Actions, above), and when the extension's code asks with `songstress.ui.refresh(target)`, where `target` is `{ page }`, `{ panel }`, `{ status }` or `{ overlay }` with the id. The server entry names the member it is for (`songstress.ui.refresh({ status: 'sent' }, { userId })`), and each of their open apps, the web, the desktop and the phones alike, renders it again where it is showing, whichever entry renders it: a target of the server entry is asked of the server again. `ui.refresh` is for a change that comes from elsewhere (a job, a hook, another member); a command's own change is drawn without it. Client code's ask is rendered at once: asked again while that render is on its way, the app renders it once more the moment it answers, however many asks came, so the last ask is never lost and none waits on a clock. The server entry's asks for one member and one target are told at most once a second, the last ask when it ends.

The server entry can also hand its own client code a message: `songstress.ui.post(message, { userId })` sends JSON (64 KiB at most, 300 a minute for one member) to that member's open apps, where the client entry hears it through `hooks.onMessage` (no permission; the manifest lists it under `hooks.client`), in the order it was sent, as it hears the notices and redraws asked with it. It is how background work (a job, a hook) tells the extension's interface that something happened. Nothing is kept: an app that is closed, starting, or not running the client code at that moment never hears it, and nothing replays it; `ui.post` refuses an extension whose client code lists no `onMessage`. A message is a best-effort signal, never state: what a surface shows is kept in the member's store and read through a stored store or `useStored` (State, below), which every surface follows. Both came with API 0.1.11: `"songstress": "^0.1.11"`.

An extension comes to and leaves the apps that are open as an admin switches it on or off, updates, allows or removes it: its entries, pages, panels, commands, themes and sources, for every member, with nothing to reload. An open page of one that has gone says so. An extension does nothing for this.

### Components

`songstress/ui` writes a tree as JSX. Each of its components emits one node of the vocabulary above, its props the node's: `Stack`, `HStack` (a horizontal `stack`), `Grid`, `Box`, `Section`, `Spacer`, `Divider`, `Collapsible`, `Tabs` and `Tab`; `Text`, `ProseText` (`prose`), `Glyph` (an icon, `icon`), `Image`, `Sprite`, `Cover`, `Badge`, `Progress`, `Callout` (a banner, `banner`), `Empty`, `Skeleton`; `Button`, `IconButton`, `Menu` and `MenuOption`, `Switch`, `Checkbox`, `Slider`, `Select`, `Segmented`, `TextInput` (`text-field`), `SearchField`, `DatePicker`; `List` and `ListItem` (a `row`), `Table`, `Tree` and `TreeItem` (a `node`), `Shelf`, `MediaCard` (a `card`); `SongItem`, `AlbumItem`, `ArtistItem`, `PlaylistItem` and `PlayButton`, Songstress's own; and `Canvas`, below. A component of the extension's own is a function of props that answers these. A renderer answers an element as it answers a tree, and an element and a hand-written tree may be mixed: a node inside an element is kept as written, wherever a component's output stands (among a Fragment's children too, in a conditional or a keyed list). A file compiles JSX this way with `"jsx": "react-jsx"` and `"jsxImportSource": "songstress/ui"` in `tsconfig.json`, which `songstress build` also sets for a project with none; the starter's templates have it.

A handler (`onPress`, `onChange`, `onSubmit`, `onSelect`, `onExpand`, a menu option's `onSelect`) is an action, or, in client code, a function: it is called with the value the person chose and may answer an action for the app to carry out. `confirmed(question, then)` asks first and runs `then` on yes. A function never leaves the sandbox: the tree names it `{ "$handler": n }`, a number the app hands back with the value.

**In client code a component is mounted.** A renderer of the client entry that answers an element keeps it while the person has its page, panel or status item open, as React keeps a component on a web page: `useState`, `useReducer`, `useRef`, `useMemo`, `useCallback`, `useEffect` and `useAsync` (a promise's `data`, `error` and `loading`) hold and change its state, and the hooks that read Songstress follow it as it changes: `usePlayer` (the player's state, with `listening.read`, from the client hooks the manifest lists: `onPlay`, `onPause`, `onTrackChange`, `onSeek`, `onVolumeChange`, `onProgress`), `useSetting(key)` and `useStored(key, initial)` (the extension's store, with `storage`; what it sets is shown at once and written, and it is live: State, below). A change renders the component again in the sandbox, and the new tree reaches the app at most once every 33 ms, and only when it differs. An event is handled in the order the person made it. When the person leaves, the mount ends and its effects are cleaned up; an app holds 16 mounts of one extension at most. A render that throws or goes over a cap keeps the last tree on screen and says why in the log; a first render that does either is the renderer's error. The runtime that does this is Preact, inside the package, and is in a bundle only when the bundle draws a component.

**On the server, and for an app that does not mount, a component renders once.** It answers its first values (state as first given, `useAsync` loading, the hooks that read Songstress their first values), and runs no effect. A function handler there is refused (`not-available`): the server's handlers are actions. A server file that draws JSX starts with `/** @jsxImportSource songstress/ui/server */`, whose types refuse a function on Songstress's components at compile time. A client renderer asked for one pass leaves a function handler out and logs it once.

**A canvas** (`Canvas`, a `canvas` node of client code) is the one place an extension draws its own pixels: a picture of its own beside Songstress's parts, never in place of one. Its `draw(context, frame)` is called for each frame the app shows, at most 60 a second and none while it is out of sight, with a 2D context or, with `context: "webgl2"`, a WebGL 2 one, in the extension's worker; `frame` is its size in points, the pixel ratio and the milliseconds since it first drew. The canvas is clear at the start of every `draw`, and the frame reaches the app as a bitmap. A `draw` that throws posts nothing, and after three in a row is called no more until its mount renders again. `onPointer` is told the pointer over it (`down`, `move`, `up`, `cancel`, `enter`, `leave`, with its place in points). Its `height` is 1 to 720 points and its `width`, left out, its parent's; its `description` is what a screen reader says. While the person asks for reduced motion a canvas is decoration and stops (a frame when it appears, after each render of its mount and when its size changes), unless its `motion` is `essential`. A tree holds two at most, and the server refuses one. The web, the Windows desktop, the macOS desktop from 13.3 and the Linux desktop with WebKitGTK 2.46 or later draw a canvas (`ClientInfo.capabilities.canvas`); the phones show a line saying where it can be seen, an older desktop one saying what it needs, so a renderer that reads `client.capabilities.canvas` draws something else where it is false. A project that draws adds `songstress/sandbox/canvas` to its `types` for the drawing types: TypeScript's library of a worker, which also names a worker's other globals, which the sandbox does not give.

**A test mounts one.** `songstress/testing`'s `mount(element)`, and the mock host's `mount(kind, id, context)` for what an entry registered, hold a target as an app holds it: `press`, `change` and `submit` use what the tree names (by its key, its id, its label or its title) and answer the action the app would carry out next (a field's `submit` with what `change` typed), once what the handler set off has shown (a stored store's write answered by the mock, and what its answer drew). The mock app carries out what an app carries out of it with no person and no device (API 0.1.17): a `play` or a `queue` action changes the mock's player, and the code hears the hooks an app tells then (`onTrackChange` and `onPlay` when the song playing changed or started, `onQueueChange`); a `navigate` opens its page (`host.navigated`); a `refresh` renders the target again; a `confirm` is answered yes and its action carried out. As in an app, code's own asks of the player (`playSongs`, `queue.add`, `next`, `previous`, `play`, `pause`, `seek`, the volume, shuffle, repeat, and the queue's edits) tell the same hooks, in an app's order: `onTrackChange`, `onPlay` or `onPause`, `onVolumeChange`, `onQueueChange`, `onShuffleChange`, `onRepeatChange`, `onSeek`, or from API 0.1.18 `onProgress` for a move while the song plays too small to be a seek, at most once a second; its `next` and `previous` move as the app's own buttons do. While the member listens privately its `player.getState` and `queue.get` answer `not-available` (API 0.1.18), as the apps answer them. An `invoke` (the test runs its command), `openUrl`, `copy`, `share`, `toast`, `notify`, `pick`, `input` and `upload` are handed back only; the command one of them names is told the app the target is held in (`CommandContext.client`; one no press led to, the web's), and once the test runs it (`host.run`, `host.upload`) and what its answer leads to (a pick's or an input's command, run with the `answer`; a `confirm`'s yes), a target of the server entry that handed it back is rendered again once, as an app renders it when all of it has ended, unless one of them answered a `navigate`; `host.dismiss()` (API 0.1.18) closes the question shown unanswered, as a person closes it (a pick, an input or an upload closed, a confirm whose yes runs a command answered no; one whose yes runs none the mock answers yes as it hands it back): nothing more runs, and the target is rendered again once if a command of the use ran, as an app renders it at the end of any chain (a press's own question closed renders nothing), one question shown at a time, as in the apps; a text field's or a slider's change renders nothing more. The mock app says `redraws`; a target mounted with a `client` that leaves it out stands in an app older than API 0.1.17, which renders it again only on a `refresh`. A `ui.refresh` renders what it names, as the apps do: every target the test holds of that kind and id, for the member the server entry names (client code's: its own app's), and nothing when none is held (one a target asks while it renders is that render), so a test that runs a command which refreshes reads the new tree with no wait. A use of a control that client code hears is a person's press, as in the apps, and a status item is pressed as its pill is, its action carried out (API 0.1.18); `draw` calls a canvas's `draw` once with a context of the test's own; `rerender` and `unmount` do what the app does; `tree` is the latest tree, read as every app reads it, and `drawn` (API 0.1.18) what it draws, the same for every kind: the screen, the panel, the overlay or the status item itself, or null when an app draws none. `subscribe(changed)` (API 0.1.18) tells `changed` each time the tree, the count of renders or the error changes, as an app's mounted session tells the place showing it, so a change the code makes later is waited for on that word, never on a clock; `until(seen)` (API 0.1.18) resolves on it once `seen` holds of the target, at once when it holds already, and refuses when the target is unmounted first.

### Conditions

A menu item, a page's navigation entry, a panel, a status item, a sidebar entry and an overlay may name a `when`: a condition the app holds it to, so it shows only while the condition holds, as VS Code's `when` clauses do. A condition is up to 200 characters:

- a key, alone (true when its value is true, a text that is not empty, or a number that is not 0) or compared to a value with `==` or `!=`;
- a value is `'text'` in single quotes, a number, `true` or `false`;
- `!` turns a condition round, `&&` and `||` join two, and parentheses group them, nested at most eight deep.

| Key | Its value | Known in |
|---|---|---|
| `platform` | `web`, `desktop`, `ios` or `android` | Every place |
| `clientCode`, `views` | The app's `capabilities` (section 6) | Every place |
| `admin` | The member is the server's admin. It only hides: a command for an admin alone is marked `admin` (section 5, `commands`) | Every place |
| `signedIn` | The extension's sign-in has an account (`contributes.signIn`): the server's, or with scope `user` the viewing member's own | Every place |
| `playing` | This device's player is playing | Every place |
| `setting.<key>` | What `settings.get` answers for one of the extension's settings, for this member on this device (never a secret) | Every place |
| `ctx.<key>` | One of the extension's context keys (`contributes.context`): as code set it, or its default | Every place |
| `favorite` | The song, album or artist the menu was opened on is one of the member's favourites | The menus of a song, an album, an artist, the queue and the player, and of a search result |
| `kind` | What a search result is: `song`, `album`, `artist` or `playlist` | The menu of a search result |
| `overlay` | The id of the overlay whose chip's menu was opened | An overlay's menu |

```json
{ "command": "send-again", "when": "signedIn && setting.mode == 'manual' && platform != 'web'" }
```

The validator refuses a condition no app can read (`WHEN_INVALID`), and a key no app knows where it stands, a setting the manifest does not declare or a secret one, `signedIn` with no sign-in, a `platform` that is none of the four, a `ctx.<key>` the manifest does not declare, and `kind` or `overlay` outside their menu (`WHEN_KEY_UNKNOWN`). An app that cannot read a condition (a key newer than it, say) leaves the item out.

### State

Client code keeps state at one of three levels, all exported by `songstress/ui` beside the hooks, on zustand's vanilla store and its persist middleware (5.0.16, MIT), which the SDK carries as it carries Preact: an author installs nothing more, and a bundle that uses no store carries none of it.

- **A component's**: `useState`, `useReducer`, `useRef`, gone when it unmounts.
- **A surface's**: `createStore(initial, actions?)` makes a store (`StateStore`): `getState`, `setState` (an object merged in, or a function of the state; `replace` puts it in place), `subscribe`, `getInitialState`. `actions` is a function of `set` and `get` that answers the functions the state carries beside its data (zustand's `combine`), so the state's type is the data's and the actions', inferred; zustand's own form, a function of `set`, `get` and the store, is taken too. It lives while the client entry runs, and every component that reads it agrees at once.
- **The member's, kept and live**: `createStoredStore(key, initial, actions?, options?)` (`StoredStore`) is a store kept in the signed-in member's part of the extension's store under `key` (the `storage` permission). What is kept is the state's fields that are no function (or what `options.partialize` picks, an object when `version` is given, else the store is refused when it is made) as plain JSON under the key, which the server entry reads and writes as it is. Every change is sent as data: the JSON Merge Patch (RFC 7396) between what was kept before it and after it, an updater run once, where it was called (one that throws changes nothing). The server merges the patch into what is kept (`storage.patch`), under the key's turn, and answers the merged value with its revision. So two writers of different fields both land, the same field goes to the later write in the server's order, a field set to `null` or to `undefined` is removed (what is kept is the state as JSON keeps it, and what shows is that too: the field shows its first value). A store sends one write of its key at a time, each with an id, the call's fourth argument after its own (`{ sender, sequence }`: the store's own sender, 16 random bytes in hex, and the write's number among its writes, from 1; API 0.1.18). A write whose answer never came (a connection dropped on its way back) is sent again as it was, with the same id, before anything newer; a server of 0.1.18 recognises a write it applied before and answers the key as it is now (`repeated: true`, the value and the revision), merging, writing and announcing nothing. So a write is applied once, and never undoes a write another app or the server's code made after it. The server remembers, for each key of a part, the newest write of each of the 64 senders that wrote it last, and, for a key no longer kept, for 30 days after its last write with an id, and of no more such keys than the part may hold, those written longest ago going first: a sender resends only its newest write of a key, and an app drops a write it sent 30 days ago and never heard answered. With a sender's newest number it keeps what that write was, and a write that is no resend of it is refused, 409 `write-id-reused`, and applied to nothing: one with that number that is another write, and any with a lower number. A device sends such a write when it lost what it kept of those it sent, and numbers a new one as one of them (put back to an earlier state from a backup, or set up from another device's; the app keeps a write it sent strictly durable before it leaves, so this is rare). The app sends it again under a new sender, so nothing changed on the device since is lost; a change that waited when the backup was made goes again too. A write the server refused (`invalid`, `limit-exceeded`, `permission-denied`, `not-available`) was never applied: what it changed goes with the next write, from what shows. A server before 0.1.18 reads no id there, and applies a write sent again once more. What the store shows is the server's value with its own changes not yet answered merged on top; the answer to a write that comes after a later read (a component shown meanwhile) shows only the changes made since that write on top of what was read, never the write's own again. `replace: true` writes the whole value. With `options.version` (a whole number from 1), the version is a field of the value itself, `$version`: a value of an older version (none noted is version 0) is handed to `options.migrate(kept, version)` and the migrated value is written whole, so a second app reading it finds it migrated; a whole value or a patch that names no `$version`, or a lower one, keeps the kept one (the host carries it; the version only goes up, and a store never sends one lower than what is kept notes), so neither server code nor an older build of the extension causes a second migration. It reads what is kept when a component first shows it, and again whenever one mounts it, an announcement names its key or the app reconnects; `persist.rehydrate()` reads again now, `persist.hasHydrated()` and `useHydrated(store)` say whether a first read has answered; `persist.hasConfirmed()` and `useConfirmed(store)` say whether the server has every change made on the device to what it shows, and `persist.onConfirm(listener)` hears it confirmed after it was not (API 0.1.18; "Stored state works offline", below). A read, a send or a migration that fails is said in the log once, naming the key; what was set still shows and is sent again with the next change, show, announcement or reconnect, never on a clock (a change made while the failed send was on its way is that next change, and goes at once); a migration that threw writes nothing. On a server before 0.1.16 (its answer to `storage.patch` says not-available), or in an app before 0.1.16 (its `host.info`), the store keeps as `useStored` did before: it reads, then writes the whole value with `storage.set`, and reads again when shown. `useStored(key, initial)` is one such store of a single value for each key, written whole (`storage.set`; a field it holds as null stays; set to `undefined`, the key is deleted): two components of one key agree at once. One key is kept by one kind of store: `useStored`'s whole write drops what a stored store of the same key changed. A versioned store sends nothing before a read has answered, so a value of an older shape is migrated before it is changed. `useStore(store, selector?, equality?)` reads a store in a component and renders it again when the part it picks changes (`Object.is`, or `shallow` for a picked object or list). The same writes give the same result on every surface and app, in the same order: nothing on this path waits on a clock.

A stored store is live. Every write to a member's key, by the server entry with `{ userId }` or by client code in any of the member's apps, is kept under the server's order (a revision, greater for each later write) and announced on that member's live connection; the app hands it to that extension's running client code alone (`storage.onChange(listener)`, no permission: a `StorageChange` names the key and the revision, never the value), and a store of that key reads it again unless it already holds that revision or a newer write of its own (a patch is answered with the merged value and its revision, a `StoredValue`, and a store skips the announcement of its own write; `storage.read(key)` answers a value with its revision; `storage.set(key, value, { ifRevision })` is a low-level write on condition for server code that needs one). One key is announced to one member at most every half second: a burst is told once more when it ends, with the newest revision. When the app reads again what realtime may have missed (its connection back from a break, the app back in front) every store is told that any key may have changed (`StorageChange` with no key). The extension's own part, which no app reads, is announced to nobody. A host before API 0.1.16 announces nothing: a store then reads again each time a component shows it. An in-app view's code has no store.

**Stored state works offline** (API 0.1.18; the apps' offline keeper). An app keeps, on the device and for the member signed in, a copy of each key client code read or wrote there: what the server last answered, at its revision, and the changes made there that the server has not answered, in order, each a merge patch or a whole value. Code in a sandbox is handed no storage: the copy is the app's. With the server reachable and nothing waiting for a key, a read is the server's and its answer is kept, and a write goes to the server at once with the copy's own id (the device's sender for that key and its next number, kept with the copy before the write leaves, in place of the store's: one whose answer the app never had, even across a restart, is sent again as it was and applied once). Otherwise: `storage.read` and `storage.get` answer the copy (the server's value with the waiting changes applied, at the server's last revision, with `confirmed: false` while changes wait; a key with no copy fails as before); `storage.patch`, `storage.set` and `storage.delete` are applied to the copy at once and queued, and answered with what then shows, `confirmed: false` (a `storage.delete` with no id, the code's own, resolves to nothing as ever); a write whose answer never came is queued as it was sent, its id with it; a write that carries options that name something (`storage.set`'s `ifRevision`, or any other) goes to the server as it was made, so the server refuses what it always refused, and is refused at once (`not-available`) while the server cannot be reached or changes of its key wait; a `storage.set`'s options that name nothing (`{}`, `{ ifRevision: undefined }`) are none, as the server takes them, and the write is kept as any plain write (API 0.1.18). `storage.keys` answers the server's keys together with those whose changes wait on the device, less the ones a waiting change deletes; a list cannot say it is unconfirmed, so it needs the server and fails without it, as before. What waits is sent when the app learns the server can be reached again, when its code host starts, when a member signs in, and before any call of its key while the server can be reached (in any instance of the app on the device), never on a clock: key by key, one write at a time, each with the copy's own sender and number (the device's, kept with the copy, so a write sent again after a restart is recognised), the write's id kept on the device before it is sent. When a key's queue is empty, the extension's running code is told the key changed (`storage.onChange`), and its stores read and confirm. A stored store keeps the word of the last answer it took: `persist.hasConfirmed()` and `useConfirmed(store)` turn false with an answer that says `confirmed: false` and true again with one that does not (true before any answer; a send that fails leaves it as it was), and `persist.onConfirm(listener)` is told each time it turns true, once, after that answer shows, with the state then; a component that reads `useConfirmed` renders again at each turn. `useStored`'s value has none of these: a value whose author wants them is a `createStoredStore`. A change made while away lands in the server's order when it is sent: on the same field it wins over writes that landed while it waited. A waiting change the call itself refuses when it is sent (the call ran and answered `invalid`, `limit-exceeded`, `permission-denied` or `not-available`, so it was never applied), or a write sent 30 days ago whose answer never came (counted from when it first left: a change not sent yet has no age), is dropped and said in the extension's log, naming the key, and the extension's code is told the key changed with no revision, so its stores read again; one the server only puts off (too many calls to the extensions this minute, the extension switched off or no longer installed, a gateway in its place) or fails for its own reason waits, and a key that cannot be sent holds back no other. A device keeps 2 MiB of one extension's member part and 32 MiB in all: copies with nothing waiting go first, least recently used; a change that still does not fit goes to the server as it was made while it can be reached (its key then keeps no copy), and is refused while it cannot (`limit-exceeded`, STORE_FULL), said once. A device whose store cannot be used (a browser set to keep no site data, its storage full) keeps nothing: each call goes to the server as it did before 0.1.18, said once in the extension's log, and a copy it could not keep after the server answered leaves that answer standing. "Cannot be reached" is no answer at all, or a 5xx whose body is none of the server's own JSON (whatever answered in its place: a gateway, a tunnel, a proxy); the server's own failure or refusal, with its JSON, is an answer. The copies are one member's, and only that member's code reads them. A session that ends (a sign-out, a session the server rejected) takes none of them: they stay, with what waits, while the device keeps that member's saved sign-in (the login screen's tile), and go once the device forgets it (the tile removed, signed in or not; a device keeps five, and a sixth member's sign-in forgets the one used longest ago), a change still waiting then dropped and said (in the app's console while nobody is signed in: no extension's log runs then). An app that keeps no saved sign-ins removes them once another member signs in. Every call is made for the member the code runs for, and the app sends nothing for a member who is no longer signed in: a call that waited for its turn while another member signed in is refused (`permission-denied`), and the server refuses a call made for another member than the one its session is of (`member-changed`, done in no one's name), what it carried then waiting for its own member. A browser's tabs share the copies, and each writes a copy back only in place of the one it read, compared in the device's store as it writes: no tab undoes what another kept, over plain http as over https. Where the page has Web Locks (https, or localhost) the tabs take turns too, which only saves sending one waiting write from two of them (sent twice, it is applied once). Each tab tells its own code: one that showed a change as waiting is told the key changed once none waits, whichever tab sent it. An app before 0.1.18 keeps nothing and answers as the server does; a store of an SDK before 0.1.18 reads an answer with `confirmed: false` as any other. `songstress/testing`'s mock host plays this in an app's code (side `client`) of 0.1.18 or later: `offline()` takes the server away until `reconnect()`, which sends what waited, key by key in the order each first waited and each key's changes in the order made, tells each key once its changes went (a change refused then is dropped, said in the log, and its key told with no revision; one failed for another reason waits for the next `reconnect()`), then any key; while away a change made elsewhere (`setStored`) is not heard; every other call an app sends to the server fails as an app fails it, `failed`, "the server did not answer" (the library's reads, the member's listening, `net.fetch`, `host.permissions`, the extension's files, a command the client entry did not register, a setting not kept on the device), while what an app answers on the device answers as ever; and the code's `onConnectionChange` hears `false` at `offline()` and `true` at `reconnect()`, before what waited is sent (API 0.1.18).

### Views

A view is the extension's own HTML file, for what Songstress's components cannot draw: a visualiser, a game, a chart of its own. An app opens a view written for the browser in the browser, apart from the app (an in-app view, below, is drawn inside the app where the app can): a tab of the browser on the web, the system's browser on the desktop, the in-app browser on a phone. It gets no `songstress` API and nothing of the app's: no storage, no session, no player. It is served by the member's own server at an address of its own that expires, and is handed the `params` it was opened with as the address's query. Any data it needs it fetches itself, as any web page does.

A view written for the browser never runs inside an app: there no browser can keep a page's script from the network (WebRTC goes round every policy). What must react to the app, or work offline, belongs in the client entry, a declared page, or an in-app view.

**An in-app view** (`inApp`, API 0.1.13) is drawn inside the app in Chromium browsers on a computer (Chrome, Edge and the others built on Chromium, whose frames have a process of their own there) and in the Windows desktop app, whose web view is Edge's, and opens in the browser everywhere else: a phone's or a tablet's browser, Safari, Firefox, the macOS and Linux desktop apps and the phones' apps (`ClientInfo.capabilities.inAppViews` says which). No script of the extension's runs in its document: its HTML and CSS are drawn as written once the app has kept only what `VIEW_MARKUP` allows (no script, link, meta, base, frame, `on…` attribute, address or `autofocus`; pictures as `data:` addresses of still PNG, JPEG or WebP whose bytes are what they name, 4,096 by 4,096 pixels in all (an `img` past them loses its picture); a `url(data:…)` in its style held to the same, within the same pixels, or the view is not drawn; every field without autofill; no style that holds `text-security`, prefixed, escaped or not, which draws what is typed as a password field's dots (`VIEW_STYLE`, `viewStyleRefused`): a view never dresses a field as a password box, and an app draws no view whose style does), at most `VIEW_CAPS.elements` elements and `VIEW_CAPS.styleChars` characters of style, counted in the file as a browser parses it (`viewWeight`: every element of its body, its scripts and a table's implied `tbody` among them, and each sheet of its head; `songstress check` and `build` count the same way), in a frame of its own whose policy loads nothing from anywhere. Its code runs in a worker beside the frame, with `songstress/view`: it changes elements by their id (`text`, `class`, `hidden`, `value`, and `image`, a cover of the library by `{ cover, id }` (a song, album, artist or playlist, by its library id) or a package image by `{ asset }`, which the app finds: never an address, `VIEW_CAPS.pictures` at once and `VIEW_CAPS.picturesPerSecond` found a second), draws on the document's canvases, and hears clicks, keys (never Esc, and never Space outside a field or a button: the app keeps them), form input, its size, the theme and messages from its client code (`ui.views.post`) as events; its place, its size and the reduced motion are known from its code's first statement (`viewState()`, from API 0.1.17), and each new size is told once (`resize`). It may call `commands.execute`, `settings.get`, `player.getState` (with `listening.read`), `ui.notify` and `host.info`, as `API_PERMISSIONS.view` lists. The theme reaches it as the CSS variables `VIEW_TOKENS`, a `dark` or `light` class and a small base sheet; under reduced motion a `reduced-motion` class, and the frame itself, whatever the view's sheet says, finishes at once every animation that has an end and holds every endless one where it stands, until the person no longer asks for less motion. A view that keeps its frame busy (more than `VIEW_CAPS.slowBudgetMs` of the last `VIEW_CAPS.slowWindowMs` in frames later than `VIEW_CAPS.slowFrameMs`) is ended as slow, and only the person opens it again; a view opens `VIEW_CAPS.opensPerMinute` times a minute at most.

**Writing one.** A view's `path` is `dist/<name>.html`, and `songstress build` makes it from `src/<name>.html` (its markup: what is in `<body>`, each `<style>` of the `<head>` before it, or the whole text of one that has no `<body>`), `src/<name>.css` (its style, when there is one) and `src/<name>.ts` (its code, when there is one, bundled as an entry is): ONE file of at most 8 MiB, the code in a `<script type="songstress/view">` and a small runner of the package's beside it, so the same file works opened in a browser, where every call answers `not-available`. `songstress build` refuses a view over the element or the style cap, or whose style holds `text-security`, and `songstress check` warns of one with nothing to build it from (`VIEW_MISSING`), of what else its page holds outside the `<body>`, which no view has (a `<link>`, a `<meta>`, a `<title>`: `VIEW_LEFT_OUT`, and `songstress build` says so too), over 8 MiB (`VIEW_TOO_LARGE`) or the caps (`VIEW_TOO_HEAVY`), of markup the app would take out (`VIEW_STRIPPED`), and of style that dresses a field as a password box (`VIEW_TEXT_SECURITY`). In code:

```ts
import { on, update } from 'songstress/view'

let count = 0
on('click', (event) => {
  if (event.id !== 'add') return
  count += 1
  update('count', { text: String(count) })
})
```

`songstress/testing`'s `openView({ html })` holds a view as the frame does, for a test that imports the view's code after it: `click`, `type`, `send` and `draw` tell the code what the person did, and `element(id)` is what its patches left. Each resolves, as client code's `ui.views.post` to an open view does (API 0.1.18), once what the code changed has been applied at the frame's own pace, by the runtime's word that nothing waits to be sent, never by a clock of the test's. Its `subscribe(changed)` (API 0.1.18) tells each patch applied, canvas made or taken away and frame drawn, for a change the code makes later on its own, and `until(seen)` (API 0.1.18) resolves on that word once `seen` holds of the view. The starter's `view` template has one, with client code that posts it the song that starts.

### Surfaces

API 0.1.13 gives an extension places beyond a page and a panel, and lets its code say what they show:

- **Badges**: `songstress.ui.sidebar.setBadge(id, badge)` puts a count (1 to 9999, shown as "99+" over 99), a dot (`'dot'`) or nothing (`null` or 0) on one of `contributes.sidebar`'s entries.
- **Context keys**: `songstress.ui.context.set(key, value)` sets one of `contributes.context`'s keys, of its type, or `null` for its default; conditions read it at once.
- **A status item from code**: `songstress.ui.status.set(id, value)` shows `value` (what its renderer would answer, without functions) in place of the renderer's answer, until `null` hands the item back to it. It shows where the item shows, even where its renderer cannot run; a phone keeps it and draws nothing, as the phones draw no status items.
- **Overlays**: `songstress.ui.overlays.register(id, render)` builds one's components (a canvas among them, in client code), held to 60 nodes; `show(id)` and `hide(id)` are code's word on whether it shows. The person alone places it (kept on each device, held inside the window), hides it with an Undo, and turns it back on from the extension's "This device" card; code never shows one the person hid. A decorative overlay takes no input; its name chip shows when the pointer is over it. At most six are drawn at once, none at a phone's width, none over the full-screen player. **The phones draw none, by decision:** nothing of an extension floats over a phone's pages or its player, a phone's settings show no switch for one, and none is asked of a renderer there. A `show`, a `hide` or a `register` in client code on a phone shows nothing and does not fail for it, so one entry serves every app (an id the manifest does not declare, or too many writes, is refused there as anywhere); `ClientInfo.capabilities.overlays` says which app draws them. What a phone should show of the same idea is a page or a panel (a `now-playing` panel shows in the player's Related pane).

Who sets a state decides where it lives. The server entry sets it for one member (`{ userId }`) or for every member, said in words (`{ everyone: true }`), as the last argument of each of the five calls; a call with neither answers `invalid`, so one that forgets its member never shows one member's state to everyone: the server keeps it across a relaunch and tells each of the member's open apps at once, four times a second at most. Client code sets it on its own device, in memory, until its code stops running there. An app lays this device's over the member's over every member's, key by key, and reads each with `readSurfaceState`. A state is 16 KiB at most; the server entry writes 10 a second for one member and one a second for every member, client code 10 a second (`SURFACE_CAPS`); more answer `limit-exceeded`.

### What a tree cannot do

By design:

- run script, expressions or timers in the app: a tree is data (a mounted component's code runs in the extension's sandbox, beside the app, never in it);
- choose a colour, a font, a size in pixels or a position, outside a canvas's own pixels: colour is said by meaning (`tone`: `default`, `muted`, `accent`, `success`, `warning`, `danger`, `info`) and the theme decides the rest, so an extension's interface takes the theme a person chose;
- load an image from the device: a picture is a cover from the library, an address the app fetches through the server, or one of the package's own images, looked up by its path and never joined into an address;
- ask for a password: a secret is a setting;
- draw outside its places, replace a part of Songstress, add a tab, or appear without the extension's mark;
- grow without bound: the apps cap a tree's size, depth and number of rows and how often it is redrawn, and do not draw a tree over a cap (`UI_CAPS` in `songstress/ui`: 1,500 nodes, 16 lists of blocks deep (8 for an app that draws version 2), 200 rows or cards an answer, 30 sections, 10 menu entries, 50 fields, 100 options, 2 buttons on a notice, 30 cards on a shelf, 6 tabs, 8 columns, 5 segments, 16 paragraphs of prose, 2 canvases; a sprite plays at most 64 frames of at most 256 pixels a side, 30 a second; a title is cut at 120 characters, a paragraph at 2,000, a status item's words at 24, a `key` at 64, and a text is shown on at most 6 `lines`). The server holds an answer to the same caps before an app sees it.

An app says which version of this vocabulary it draws (`ClientInfo.ui`; this document describes version 3, which added the layout blocks, the controls, lists, tables and trees as blocks, sprites, covers and the package's own images; version 2 added trees, status items, notices, `pick` and `input`). A node it does not know is shown as "needs a newer app", and an action it does not know does nothing: a renderer reads `client.ui` and answers what that app draws.

Every app reads a tree with one reader, `songstress/ui/reader` (which `songstress/ui` exports whole): `readScreen`, `readPanel`, `readStatus` and `readAction` rebuild what a renderer answered node by node, keep a node they do not know as `{ type: "unknown" }`, leave out what an extension may not say, and refuse a tree over a cap (`too-large`) or one that is no tree (`unreadable`). An extension's own tests read its trees with them to see what Songstress draws: a tree they keep whole is drawn as written.

## 11. Providers

A provider is declared under `contributes.providers.<kind>` and registered, in the server entry and under the same id, with `songstress.providers.<kind>.register(id, provider)`. It needs the permission `providers`; a `scrobble` provider, which is handed members' plays, needs `listening.read` too and hears only the members who granted it.

Every source has an `id` and may have a `name` (as people read it; left out, the extension's name). The same id under several kinds is one source, with one name and one group (`PROVIDER_MISMATCH`).

| Kind | The manifest also says | Code answers |
|---|---|---|
| `search` | `types`: what a search finds, of `track`, `album`, `artist`, `playlist`; optionally `group` | `search(query)`: results of each type asked for |
| `lookup` | `types`: what it opens by id; optionally `group` | `track(id)`, `album(id)`, `artist(id)`, `playlist(id)`, for each type listed |
| `links` | `patterns`: the links it reads; optionally `group` | `resolve(url)`: what the link is |
| `lyrics` | | `find(song)`: synced or plain lines, "instrumental" or nothing |
| `metadata` | `supports`: `discography`, `enrich`; optionally `group` | `releases`, `topTracks`, `releaseTracks` for a discography; `enrich(track)` for a track's missing facts |
| `artwork` | `supports`: `artist-photo`, `album-cover` | `artistPhoto(artist)`, `albumCover(album)` |
| `artistInfo` | `supports`: `biography`, `similar` | `biography(artist)`: who they are, in words; `similarArtists(artist, limit)`: the artists like them |
| `scrobble` | | `scrobble(play)`, and optionally `nowPlaying(play)` |
| `recommend` | `modes`: `track`, `artist`, `context` | `similarTracks`, `artistRadio`, `contextMix` |
| `play` | | `resolve(track)`: where one whole audio file is |
| `download` | `qualities`: `id`, `title` and optionally `lossless`, best first | `check(track)`, then `locate({ id, quality })`: where the audio is |

A picture or words of a source's may carry its `credit` (API 0.1.14): who to name (`text`, at most 200 characters), the page it is from (`url`) and its licence (`license`, at most 100 characters), as a licence such as CC BY-SA asks. An artist's photo and biography carry it as a field, and `albumCover` answers `{ url, credit }` in place of the address. An app shows a credit wherever it shows what it credits; one without its `text` is no credit. Songstress keeps a credit with what it credits, and only as long: a photo's and a biography's with the artist, until another photo or biography takes their place, and a cover's with the picture itself, so a cover a file's own picture replaces loses it. The music server answers them in its `songstress` fields: `photoCredit` on an artist, `biographyCredit` on `getArtistInfo2`, `coverCredit` on `getAlbum`, and the about route's biography carries its `credit`.

- **`lookup` and `metadata`.** A `lookup` source's artists and albums give their discographies as well: an artist's `albums` and `topTracks`, an album's `tracks`. Declare `metadata` with `discography` for a source that answers discographies without pages of its own to open, and with `enrich` for one that fills a track's missing facts.
- **`artistInfo`** is what an artist's page says about them. A biography is plain text, its paragraphs apart by a line break, of which the first 4000 characters are kept; it may carry the page it is from (`url`, http or https, at most 2000 characters) and its language (`language`, a BCP 47 tag such as `en` or `pt-BR`). Similar artists come most alike first, 50 at most, each named by the source's own id; Songstress finds them in the library by name and by the catalogue ids they carry. Both are asked by the server for itself, with what the library holds under the artist's name, and kept: `null` is the answer of a source that cannot tell the artist from a namesake. The kind came with API 0.1.6, so a manifest that has one asks for it: `"songstress": "^0.1.6"`.
- **`group`** names the catalogue of Songstress's own that the source reads too: `musicbrainz`, `spotify`, `deezer`, `tidal`, `itunes` or `ytmusic`. Its results are then merged with that catalogue's and it speaks that catalogue's ids. Left out, the source is a group of its own.
- **A link pattern** is a host with an optional path that a link must begin with (`soundcloud.com`, `example.com/album/`), or an app link's scheme (`spotify:`). A host also takes links to the hosts under it. The longest pattern that fits a link wins. `http:` and `https:` alone are refused (`LINK_PATTERN_TOO_BROAD`).
- **Beside, never instead.** A source joins switched off or last, the admin's order decides, and one that fails never fails the rest. Lyrics from a provider never replace the lyrics a song's own file carries. Its results carry the extension's mark, so people can tell them from Songstress's own.
- **Lyrics, as they are shown.** A lyrics answer is rebuilt before anyone sees it. At most 2000 lines are kept. Each line's `text` is one line of at most 500 characters: line breaks and tabs become spaces, control characters go, and runs of white space close up. An empty line stays, as a pause. A `startS` below 0 or past seven days is dropped. The lines are synced only when every one has its `startS` and none comes before the line above it (equal times may follow each other); otherwise every time is dropped and the lyrics are shown as plain text, since the server never sorts them. `synced` is worked out again from the lines. There is no word-by-word timing. A `found` answer with no lines is read as `none`.
- **When lyrics are asked, and what is kept.** A lyrics source is never asked while a song plays. It is asked once an admin adds it to the server's lyrics order (beside Songstress's own lyrics sources, kept with the library's enrichment), by the server's nightly library pass, about the tracks that have no synced lyrics yet, those with plain lyrics included: one track at a time, at most 1000 a night, each source in that order until one answers synced lyrics or `instrumental` (a plain answer is kept while the rest are asked). A `find` has 10 seconds. A track with plain lyrics is asked because one of Songstress's own sources may match it exactly enough to replace them with synced ones; an extension's answer is never that sure, so its lyrics are written only to a track that has none at all, synced as LRC or else as plain text, and never replace lyrics a track already has. No answer is cached as such: the track keeps its last outcome and is asked about again only once that has rested (`none` 30 days, then 180; `instrumental` a year; plain lyrics 30 days, doubling up to 180; a failure a day, doubling up to 30). After ten failures in a row the night's pass pauses five minutes, then goes on; a `rate-limited` failure's `retryAfterS` does not lengthen that pause, so a source that is rate-limited keeps its own pace.
- **`play` and `download`** are switched off until the admin turns each on. An extension that has either may be listed in the Marketplace like any other. Search never plays a song the library does not have: its rows have Acquire, and Play once the song is in, which a `download` provider serves. A `play` provider is what radio, Auto DJ and Smart Shuffle stream from when they play a song of its source before it is in the library; it plays what the `search` provider of the same id found (`PROVIDER_PLAY_NEEDS_SEARCH`). Both answer where the audio is, as addresses; Songstress fetches it, under the extension's own network permissions on every hop, and joins segments itself: over https from the public hosts of `network`, and, from API 0.1.17, over http or https from the targets of `network.local`, a server at home. A public address never redirects to one at home, and no header the source asked for follows a redirect to another server (another scheme, host or port), whatever a key is called there. An address with a sign-in before its host (`https://name:password@…`) is not fetched: send it in a header. Nothing is decrypted. A `download` may answer the address of a service that converts while it sends: the header of such a file is written before its length is known, and the server writes it whole again as it lands, the audio the same bit for bit (one before API 0.1.18 kept a FLAC at 0:00 and could refuse an MP3 as another recording). A file a `download` source brings is kept only in a format the admin allows, in Manage ▸ Acquisition ▸ Settings: FLAC and ALAC from the start, AAC and MP3 once they allow them. Any other lossless file goes by FLAC's switch and any other lossy one, Opus say, by AAC's, and an upgrade keeps a lossless file alone. A source whose chosen quality names its format in its `title` (`AAC 320 kbps`) is named there beside that format.
- **Failure.** "Nothing found" is an empty list or `null`. A failure Songstress knows what to do about is thrown as a `ProviderFailure` with one of four codes: `rate-limited` (with `retryAfterS`), `sign-in-required`, `not-configured`, `unavailable`. Anything else thrown counts as the provider being broken for now.
- **Asked on the mock** (API 0.1.18). `songstress/testing`'s `host.provider(kind, id)` is, without a manifest, the object the code registered. With the manifest, each method is asked as the server asks it, and what the server refuses comes back in its words, the source never called: a source the manifest does not declare (`no-source`, "Tunes has no source \"x\"."), a method its declaration does not offer (`not-offered`, "Tunes does not offer lookup.album."), a play provider the admin turned off (`host.setPlay(id, false)`; "Playing from Tunes is switched off."), a scrobble for a member who said no to `listening.read` ("Tunes may not hear this member's plays."). Its defaults are the mock's: play on, every member's yes. The source is told the context last (`{}` when the test gives none), a `similarArtists` limit held to 1 to 50 and its answer cut to it. What it answers or throws comes back as it is; the server answers a throw as `provider-failed` with the `ProviderFailure`'s code, or `broken` for anything else, which the mock leaves to the server, with the deadlines and its reading of an answer.

## 12. Themes

A theme sets the colours the apps draw. Songstress's own look is the only one an app carries: every other theme is an extension's, which the server's admin installs, and each member picks from the themes installed there. A theme may set every colour token below, Songstress Red's place included. It sets no more than that: what is Songstress's own keeps its look whatever the theme ("What no theme reaches", below).

### Looks

A theme has a dark look, a light one or both, as its `appearance` says (section 5). A phone in dark mode shows a dark look and one in light mode a light look; Android shows a theme's dark look when it has one, else its light one. The web and desktop apps show the appearance their person picks (dark, light, or the device's own), dark until they pick one. A person may take the dark look of one theme and the light look of another, and each app keeps what they took on that device.

A look is an object of these fields, every one optional, though a look holds at least one:

- `colors`: the colour tokens below, by name, each a colour (below, "Colours").
- `seed`: one colour the look grows from where it names no other. The seed is the accent, and the stage and the text take a little of its hue (in Material's HCT colour space: tones 6 and 92 in a dark look, 98 and 10 in a light one). A look of one seed is a whole theme.
- `glow`: one to three colours for the ambient light behind the stage of the web and desktop apps. Without it, the accent.

A dark look and a light look are written alike.

### The tokens

| Token | May be translucent | Where it shows |
|---|---|---|
| `background` | | The stage behind every screen: lists, a tab's root, the window |
| `surface` | | Grouped rows, cards and sheets on the stage; Android's tab bar |
| `surface.raised` | | What sits on a surface: menus, popovers, the disc of a pull to refresh |
| `surface.hover` | yes | The wash under a pressed or hovered row, and behind secondary controls |
| `sidebar` | | The sidebar of the web and desktop apps |
| `border` | yes | Hairlines between rows, and around cards and fields |
| `text` | | Words: titles, rows, body copy |
| `text.muted` | | The second voice: an artist under a title, a caption |
| `text.faint` | | Placeholders, chevrons, and captions that repeat what is beside them |
| `accent` | | The theme's colour in Songstress Red's place: icons, active states, progress, links, the tab bar's tint, focus rings |
| `accent.fill` | | A filled accent that carries a label: Play, a primary button, a selected segment, a badge |
| `accent.fill.pressed` | | A filled accent under a press or the pointer, and the far end of Play's sweep |
| `accent.onFill` | | The label on a filled accent, at rest and pressed |
| `success` | | Lossless audio, done, connected |
| `warning` | | Lossy audio, something to look at |
| `danger` | | Delete, Sign Out, errors, a menu's destructive items |
| `info` | | Work in progress: running, importing |

The tokens are few on purpose: each is a role many parts of the apps share, never one control's. There is no token for one button's border or one row's hover; a part of the apps takes its colours from these roles, and a new token comes only when a role the apps draw has none (see "Versions").

### Colours

A colour is written in any of these forms, as CSS writes them:

- hex: `#RGB`, `#RGBA`, `#RRGGBB` or `#RRGGBBAA`, in either case;
- `rgb()` and `rgba()`, the two alike: three channels, each 0 to 255 or 0% to 100%, and an optional alpha, between commas (`rgb(108, 182, 255)`, `rgba(108, 182, 255, 0.5)`; the three channels of one kind) or between spaces with the alpha after a slash (`rgb(108 182 255 / 50%)`);
- `hsl()` and `hsla()`, the two alike: a hue in degrees or as an angle (`deg`, `grad`, `rad`, `turn`), a saturation and a lightness from 0% to 100%, and an optional alpha, between commas or between spaces as `rgb()`'s are (between spaces, a saturation or a lightness may be a plain number of percent).

An alpha is 0 to 1 or 0% to 100%. A function's name is in lower case; a colour is at most 64 characters. A name (`red`, `transparent`), `currentColor`, `var()`, a gradient and the other colour spaces (`oklch()` and its kind) are not colours a theme writes.

Each colour is read into one form, `#rrggbb`, or `#rrggbbaa` when its alpha is below 1, in lower case, every part rounded to the nearest byte; it is all an app's engine, the rules below and the server ever see, and the server hands the apps every colour in it. Only `border` and `surface.hover` may be translucent: an alpha below 1 anywhere else, the seed and the glow included, is refused (`THEME_COLOR_ALPHA`, naming the token), as a colour in no form is (`THEME_COLOR`). `songstress/theme` reads them as the apps do: `parseColor` a colour, `normalizeLook` a whole look. The forms and their answers are `corpus/colors.json`.

### What a look leaves out

An app fills every token a look leaves out. It derives it from the look's own colours where it can, so a theme's few colours keep the apps' order of surfaces and voices:

- the seed, for the accent and the tint of the stage and the text;
- `surface` from the background with 8% of the text in it, and `sidebar` as the surface;
- `surface.raised` from the surface with 6% of the text, `border` from the surface with 12%, and `surface.hover` as the text at 8%;
- `text.muted` and `text.faint` from the text, 30% and 50% of the way to the background;
- `accent.fill` from the accent as written; `accent.onFill` as white or near black, whichever reads; and `accent.fill.pressed` from the fill moved 16% away from its label (toward black under a light label, toward white under a dark one), so the label reads better pressed than at rest, and at 5:1 or more.

Anything else it takes from Songstress's own look of the same appearance. A colour the app fills in is moved to the nearest tone of it that meets the rules below; a colour the look writes is never moved to fill the look in (where the apps write words in a voice, below, they show it at a tone that reads). So a look of three colours is a whole theme.

### What no theme reaches

These keep Songstress's own look whatever theme is showing, Songstress Red included, and no look has a field for them:

- the logo and the app's icon, and the brand art beside the sign-in form;
- Wrapped's stories and the share cards;
- the pages a public link opens: a shared playlist or song, a public Wrapped;
- the first run, and its art;
- supporters' medals and their tiers' art.

The full player, and a page's header over its artwork, are themed like every other screen: they are drawn from the tokens of the look showing, light when that look is light. The stage under the artwork is `background`, the words are `text`, `text.muted` and `text.faint`, the controls `accent`, and Play `accent.fill` with `accent.onFill` on it. Their words lie on a floor, the look's `background` at 90% over the artwork's blur, so a cover shows through by 10% at most, and the rules below hold them there over the darkest artwork and the lightest. Under Songstress's own look the player stays as it is, dark in either appearance: that is Songstress's own design.

No theme reaches what the system draws or the app's binary carries: the splash screen, widgets, the watch and car screens, the system's own menus, alerts and pickers; nor pictures (covers, avatars).

### Colours that follow the tokens

These are never written: each app makes them from the tokens.

- An accent label on a grouped surface: the accent where it reads there (4.5:1), else the text.
- Words in a second or third voice or a status colour (`text.muted`, `text.faint`, `success`, `warning`, `danger`, `info`): the look's colour where words in it read at 4.5:1 on `background`, `surface` and `surface.raised`, else the nearest tone of it that does, its hue and chroma kept. The rules below hold these colours to less (a placeholder, a glyph); words never read by less. `text`, the grounds and the accent are never moved, and Songstress's own looks read as they are.
- Android's touch ripples, the text at 10%, and the tab bar's selected mark, the accent at 16%.
- Android's snackbars: a light surface made from the text and the background, with the action in the first of `accent.fill.pressed`, `accent.fill` and `accent` that reads on it.
- Android's own controls (switches, segmented buttons): Material 3's roles, the primary ones from the accent and the rest from the neutrals.
- The disc behind a reaction's emoji: the dark look's text at 80%.
- On the web and the desktop: the glass of a card, the surface at 78% over the stage; the glass of the chrome (the sidebar, the player bar, sheets), the sidebar at 86%; washes and hairlines the apps draw in a touch of white on Songstress's own dark look, in a touch of the text; the chrome's active item (the sidebar's page), the accent's words on a tint of the accent up to 15%, as strong as those words still read on it, else the text on a 10% tint; focus rings and the charts' heat, from the accent.

### The rules

A look is shown only if it meets these, once it is filled. Contrast is WCAG 2's ratio.

- The background's relative luminance is under 0.10 in a dark look and over 0.55 in a light one, so the system's bars read on it.
- `text` on `background`, `surface`, `surface.raised` and `sidebar`: 4.5:1.
- `text.muted` on `background` and `surface`: 4.5:1.
- `text.faint` on `background`: 3:1. On `surface`: 3:1, and 2.9:1 in a light look.
- `accent` on `background`: 4.5:1. On `surface`: 3:1.
- `success` and `warning` on `background` and `surface`: 4.5:1, and 1.9:1 in a light look (iOS's own light green and orange).
- `danger` and `info` on `background` and `surface`: 4.5:1.
- `accent.onFill` on `accent.fill` and on `accent.fill.pressed`: 4.5:1.
- On the full player's floor, over black artwork and over white: `text` and `text.muted` 4.5:1, `accent` 3:1.

4.5:1 is a floor, not a target: words read best nearer 7:1, and the official themes aim there wherever their palette allows. The rules are the apps' own. Each app holds a theme to them before it applies one: a look that fails is not shown, and the theme already showing stays. `songstress check` runs the apps' code and reports a look that fails as `THEME_CONTRAST` or `THEME_LUMINANCE`, with the ratio it reaches, so the official list never carries one. The manifest's validator holds a theme to its shape and each colour to its form and its place (`THEME_COLOR`, `THEME_COLOR_ALPHA`) wherever it runs, on a server that installs one too, and a server holds each theme file to the same when it installs the package (section 3).

### A theme file

A theme's looks may live in a file of their own, which the theme names by its `path`: a JSON object holding `dark`, `light` or both, written as the manifest would write them, and optionally its schema's address as `$schema` (`https://songstress.app/schema/theme/v1.json`; `schema/theme.v1.json` in this package). It is at most 16 KiB, read as strictly as the manifest is (section 13), and holds exactly the looks its theme's `appearance` names.

```json
{
  "$schema": "https://songstress.app/schema/theme/v1.json",
  "dark": { "colors": { "background": "#2e3440", "text": "#eceff4", "accent": "#88c0d0", "border": "rgb(236 239 244 / 12%)" } },
  "light": { "colors": { "background": "#eceff4", "text": "#2e3440", "accent": "hsl(212, 42%, 40%)" } }
}
```

`parseThemeFile`, in `songstress/manifest`, reads one for a tool, and answers its looks as written; `normalizeLook` puts each in its one form.

### Versions

The tokens are version 1, the theme file's schema with them. A token is never renamed and never changes its meaning. A new one comes with a new minor version of the API and a default that follows from the others: a manifest that writes it says so in `engines.songstress`, and an older server refuses it rather than misread it. Themes as this section has them came with API 0.1.3, so a manifest that has one asks for it: `"songstress": "^0.1.3"`.

## 13. Validation

One validator checks a manifest everywhere: in a tool, when a server installs, when a listing is submitted. It works in four stages, and a stage runs only when the ones before found nothing.

1. **The reader.** The size, the depth, that the text is UTF-8 JSON, that no object names a key twice.
2. **The schema.** The shape `schema/extension.v1.json` describes. A manifest it refuses whose `engines.songstress` leaves the checking host out has one problem, `ENGINE_UNSUPPORTED`, and none of the schema's (from API 0.1.17): a later API may add to the shape.
3. **The rules.** What a schema cannot say.
4. **The listing rules**, only for the official list.

There are two profiles: `install`, what a server takes from a link or a file, and `listing`, what the official list asks on top. A server also knows where a manifest came from, which the validator is not told: from a GitHub link or a file it refuses the publisher `songstress` with `ID_RESERVED` (section 4).

Each problem has a stable code, a [JSON Pointer](https://www.rfc-editor.org/rfc/rfc6901) to where it is, and a sentence. The code and the pointer are the contract, the same for every implementation; the sentence is for a person and may be reworded. `corpus/README.md` says how another parser is held to the same answers.

```ts
import { parseManifest } from 'songstress/manifest'

const result = parseManifest(bytes, { profile: 'listing' })
if (!result.valid) for (const issue of result.issues) console.log(issue.code, issue.pointer, issue.message)
```

### The reader's codes

| Code | Means |
|---|---|
| `MANIFEST_TOO_LARGE` | The manifest is larger than 256 KiB |
| `MANIFEST_TOO_DEEP` | Objects and lists are nested more than 16 deep |
| `JSON_INVALID` | The text is not UTF-8 JSON, or holds a number too large to read, or a damaged character (half a surrogate pair, or U+FFFD) |
| `JSON_DUPLICATE_KEY` | An object names a key twice. The pointer names the key |
| `THEME_FILE_TOO_LARGE` | A theme file is larger than 16 KiB. A theme file is read by the same four checks, its own size first |

### The schema's codes

One for each kind of thing the schema asks. For a missing or an unknown field the pointer names the field itself.

| Code | Means |
|---|---|
| `SCHEMA_TYPE` | A value is of the wrong type |
| `SCHEMA_REQUIRED` | A required field is missing |
| `SCHEMA_UNKNOWN_PROPERTY` | A field the manifest does not have |
| `SCHEMA_ENUM` | A value is not one of those allowed |
| `SCHEMA_CONST` | A value is not the one value allowed |
| `SCHEMA_PATTERN` | Text is not in the form asked |
| `SCHEMA_LENGTH` | Text is too short or too long |
| `SCHEMA_RANGE` | A number is too small or too large |
| `SCHEMA_ITEM_COUNT` | A list has too few or too many items |
| `SCHEMA_DUPLICATE_ITEM` | A list says the same thing twice. The pointer names the list |
| `SCHEMA_PROPERTY_COUNT` | An object that must hold something is empty |

### The rules' codes

| Code | Means |
|---|---|
| `TEXT_UNSAFE` | Text holds a control, invisible or direction-changing character |
| `ID_RESERVED` | The id's publisher is a name Songstress keeps for its API, or `songstress` from anywhere but the official list |
| `NAME_RESERVED` | Raised by no rule: an extension may have any name. Only `songstress` 0.1.14 and servers before 0.56.1 raised it, for a name that held `Songstress` |
| `VERSION_INVALID` | `version` is not a semantic version |
| `ENGINE_RANGE_INVALID` | `engines.songstress` is not a range of section 14 |
| `ENGINE_UNSUPPORTED` | `engines.songstress` leaves out the API version of the host that is checking |
| `PATH_OUTSIDE_PACKAGE` | A path is not a plain path inside the package |
| `BANNER_NOT_16_9` | The banner's stated size is more than a hundredth off 16:9 |
| `ASSET_TYPE` | An asset's path does not end in `.png`, `.jpg`, `.jpeg` or `.webp` (API 0.1.12) |
| `ASSET_DUPLICATE` | Two assets name one file (API 0.1.12) |
| `ENTRY_REQUIRED` | Something needs code in an entry the manifest does not have |
| `ENTRY_UNUSED` | An entry that nothing in the manifest would ever start |
| `PERMISSION_REQUIRED` | Something needs a permission the manifest does not ask for |
| `PERMISSION_UNUSED` | A permission nothing in the manifest could use |
| `NETWORK_LOCAL_NOT_PRIVATE` | A `network.local` target outside the private and loopback ranges |
| `DUPLICATE_ID` | Two contributions of a kind share an id, two settings a key, or a menu names one command twice |
| `MENU_COMMAND_UNKNOWN` | A menu item names a command that is not declared |
| `SIDEBAR_TARGET` | A sidebar entry names not exactly one of `page`, `view` and `command`, or one that is not declared |
| `OVERLAY_CONTENT` | An overlay names not exactly one of `render` and `view`, or a view that is not `inApp` |
| `ROUTE_DUPLICATE` | Two routes answer the same method and path |
| `JOB_SCHEDULE` | A job names both `every` and `at` |
| `LINK_PATTERN_TOO_BROAD` | A link pattern would claim every web link |
| `PROVIDER_PLAY_NEEDS_SEARCH` | A play provider with no search provider of the same id |
| `PROVIDER_MISMATCH` | One source with two names or two groups |
| `SETTING_DEFAULT_INVALID` | A default its own setting would refuse |
| `SETTING_RANGE_INVALID` | A minimum above its maximum |
| `SETTING_OPTION_DUPLICATE` | Two options with the same value |
| `WHEN_INVALID` | A `when` condition is not in the grammar every app reads (section 10) |
| `WHEN_KEY_UNKNOWN` | A `when` condition names a key no app knows where it stands, a setting it may not read, or a value its key never has |
| `THEME_LOOKS` | A theme's looks are not the ones its `appearance` names, or are written both in the manifest and in its file |
| `THEME_COLOR` | A colour of a look is not one of a theme's forms, or a part of it is out of its range (section 12, "Colours") |
| `THEME_COLOR_ALPHA` | A colour of a look is translucent where its place is opaque: anywhere but `border` and `surface.hover` |

### The listing's codes

| Code | Means |
|---|---|
| `LISTING_FIELD_REQUIRED` | One of `license`, `repository`, `categories`, `icon`, `screenshots`, `about` is missing |
| `LISTING_LICENSE` | The licence is not one of: `MIT`, `MIT-0`, `Apache-2.0`, `BSD-2-Clause`, `BSD-3-Clause`, `ISC`, `0BSD`, `Zlib`, `Unlicense`, `BSL-1.0`, `BlueOak-1.0.0`, `Artistic-2.0`, `UPL-1.0`, `NCSA`, `PostgreSQL`, `MPL-2.0`, `EPL-2.0`, `EUPL-1.2`, `LGPL-2.1-only`, `LGPL-2.1-or-later`, `LGPL-3.0-only`, `LGPL-3.0-or-later`, `GPL-2.0-only`, `GPL-2.0-or-later`, `GPL-3.0-only`, `GPL-3.0-or-later`, `AGPL-3.0-only`, `AGPL-3.0-or-later` |
| `LISTING_REPOSITORY` | `repository` is not `https://github.com/owner/name` |
| `LISTING_SCREENSHOTS` | Fewer than three screenshots. Raised only before API 0.1.18: a listing needs one |

## 14. Versions and stability

Three numbers are in play.

**`manifestVersion`** is the version of the manifest's format, `1`. A change that an older reader would misread makes a new format with a new schema at a new address; `1` stays readable.

**`version`** is the extension's own. It is a semantic version, compared as semver.org says: a prerelease comes before its release, and build metadata is ignored.

**`engines.songstress`** is held against the version of the extension API, which is the version of this package (`API_VERSION`). The server, the desktop app and the phone apps share no release number, so none of them could be the yardstick. A range is one of:

| Range | Takes |
|---|---|
| `^1.2.0` | From 1.2.0 up to, not including, 2.0.0 and its prereleases. For 0.x: `^0.2.0` stops before 0.3.0, `^0.0.3` before 0.0.4 |
| `~1.2.0` | From 1.2.0 up to, not including, 1.3.0 and its prereleases |
| `>=1.2.0` | 1.2.0 and everything after it |
| `>=1.2.0 <2.0.0` | From 1.2.0 up to, not including, 2.0.0. This lets in 2.0.0's own prereleases: write `<2.0.0-0` to keep them out |
| `1.2.0` | That version alone |

There is no `*`, no `x`, no `||`, and exactly one space between the two halves of the fourth form. `corpus/engines.json` is the table every implementation agrees with.

The ends of `^` and `~` are npm's (`^1.2.0` stops before `2.0.0-0`). Membership is not: npm leaves a prerelease out of a range unless the range names a prerelease of the same version, while here a version is inside a range whenever its precedence is, as with npm's `includePrerelease`. The version held against the range is the host's own, and a host on a prerelease of a compatible line (`1.3.0-beta.1` against `^1.2.0`) should still run the extension.

The vocabulary of the declared interface has a number of its own (`UI_VERSION`, section 10), which moves with the API: version 3 came with 0.1.12. An extension that draws a node of version 3 asks for `"songstress": "^0.1.12"`, so a server on an older API refuses to install it rather than leave the node out; an app tells its renderers which version it draws (`ClientInfo.ui`), and draws a newer node as "needs a newer app".

**What may change, and when.**

- The API follows semantic versioning. While it is 0.x, a minor version (0.1 to 0.2) may break and a patch version only adds, which is what `^0.1.0` assumes. From 1.0.0 on, only a major version breaks.
- The public surface of this package is frozen in `api/surface.txt`. A change to it that does not come with a new version fails the package's tests. From 0.1.17 the package carries the file (`node_modules/songstress/api/surface.txt`), so an extension's own tests can hold what it covers to the version it builds on.
- Additions are quiet: a new optional manifest field, a new hook, a new permission, a new component, a new error code arrive with a new patch version of the 0.1 line (0.1.11 to 0.1.14 each added). A manifest that uses one says so through `engines.songstress`, and an older host refuses it rather than misread it. A patch only adds: something taken away or renamed would be 0.2.
- What a patch may also do is tighten a rule or a limit for safety. Each such change is listed by the version that made it, on the docs' Versions page ("What changed for code written earlier"): 0.1.18 runs nothing of an extension for whoever lacks a `required` setting (section 5), as these words always said and no server before it did; 0.1.14 counts the player's asks older than it (`play`, `pause`, `next`, `previous`, `seek`, `queue.add`), holds every one of them in a Jam or for another device to a person's press, and tells no extension of a play made while the member listens privately.
- An error code is never renamed and never changes its meaning.
- A host runs an extension whose `engines.songstress` takes the host's API version. A server refuses to install any other (`ENGINE_UNSUPPORTED`). A server that moves past the range later, or is put back to before it, runs nothing of the extension and offers nothing of it (API 0.1.18): it stays installed and switched on, with its settings, its store and its members' yeses; its page in Manage says that it doesn't run on this server and whose update helps; and it goes on by itself with that update.
- **An app is the host of the client entry** (API 0.1.18). It tells the server its API version, and is handed the client entry only where the range takes it. Anywhere else it draws what the server entry renders as ever; a page of the client entry's keeps its place and says what needs an update, the app or the extension; the client entry's panels, status items, commands and overlays are left out; and an in-app view opens in the browser. An app released before API 0.1.18 says no version and counts as one of 0.1.17, and a server before API 0.1.18 hands the client entry to every app. So client code that asks for `^0.1.18` or later never meets an older app or server; with a range that starts earlier it may, and it asks `ClientInfo` and `songstress.host.info()` before it counts on something newer.
- A host may carry more than one line of the API, and runs an extension on the newest its range takes.
- `testdata/data/api-ranges.json` is the table of these cases that the server, the apps and the mock host are each held to. `createMockHost` throws for `versions` at which Songstress would run nothing of the entry under test.
- `songstress check` warns, failing nothing, of each field of a manifest, each call in an extension's code, and each component or hook of songstress/ui its code imports or node only a later vocabulary has that it writes by hand, that hosts carry out only from a later version than the lowest its `engines.songstress` takes (`ENGINE_FIELD_NEWER`, `ENGINE_CALL_NEWER`, `ENGINE_UI_NEWER`; a node type an earlier vocabulary also named, as `list` or `switch`, is never dated), of more of something than such a host takes, which refuses the install (`ENGINE_LIMIT_NEWER`: a list, a size or a file that API 0.1.18 has more room for), of client code that calls songstress/ui's `usePlayer` while the manifest lists none of the client hooks it follows the player by (`PLAYER_HOOKS_UNLISTED`), and of a register made as an entry loads for a permission the manifest does not ask for (`REGISTER_UNASKED`, section 8). The package dates each in `src/cli/since.json`, by the first version whose hosts carry it out: routes, jobs, the hooks `onFavorite`, `onPlaylistChange`, `onLibraryChange` and `onScanComplete`, and reading playlists were taken in a manifest before 0.1.11 and carried out from it.

## 15. Not in this version

Left out on purpose, so that nothing here promises what is not there. Each can be added without breaking an extension written today.

- **Permissions for reading audio files and converting audio**, and a playlist's sharing (making one public) or a smart playlist's rules from an extension. No call needs them yet. A download's audio is fetched and joined by Songstress itself.
- **A download action**: an extension's own file reaches a person through a route of its own (JSON) or a page.
- **Signed-out routes.** Every route is for a signed-in member. Where on the server an extension's routes are served is the host's to say.
- **Keyboard shortcuts**, a **command palette** of an extension's own commands, an **activity bar, a side panel or a status strip** of an extension's own, and **more than one language** for a manifest's text.
- **Notices kept for later.** A notice reaches the apps a member has open, and only those.
- **Hooks in an in-app view's code**, and SVG in its markup. Client code hears the hooks and posts to its view (`ui.views.post`).
- **In-app views on the phones, and in Safari and Firefox**, which open them in the browser. Sidebar entries, badges and context keys are on every app. Status items and overlays are drawn on the web and the desktop alone, and no phone version of either is to come (section 10, "Status items" and "Surfaces").
- **A connection that stays open**: a WebSocket, a server's event stream, presence, a chat's or a home's live state. `net.fetch` is the one way out, it answers once, and no answer takes longer than 30 seconds. A job that asks again on a schedule is what there is.
- **A member's time zone.** Dates on the server are in UTC, and a job's `at` is the server's own clock, so a day or a week an extension closes is the server's, not a member's who lives elsewhere. Client code has its device's.
- **Limits an extension can read, or have raised.** They are the same for every extension: a call's time and memory, its two instances and its third crash in five minutes (section 1), its store's 10,000 keys and 8 MiB (section 9), its requests (section 9), a tree's `UI_CAPS` (section 10). A call past one says which it met; none says how much is left.
- **Anything on a watch, in a car or in a widget.**
- **For components:** a canvas on the phones, keyboard input or focus inside a canvas, and a canvas that draws a member's file; the five screens written as components; a function handler in rows that come by `nextCursor` or nodes asked for by `node` (they belong to no mount); `useContext`, `useLayoutEffect`, `useId` and refs to nodes (there is no node to measure); text input in a table, sorting its columns, and dragging rows into an order; transitions between trees.
- **IPv6 addresses as `network.local` targets.** Name the device by its host name instead.
- **Link patterns that follow the targets an admin names.** A pattern is written in the manifest, so a link to a server at home is handled only when the manifest names its host.

## 16. Notes: what this follows

Each detail below that this specification takes from an established system was checked against that system's own documentation on 2026-11-17. Where Songstress differs, the note says so.

**The manifest and its versions**

- A standalone manifest with its own format number, `manifestVersion`: Chrome's `manifest_version`, "the version of the manifest file format that your extension uses" ([Chrome: manifest file format](https://developer.chrome.com/docs/extensions/reference/manifest)).
- `id` as `publisher.name`: "The id of an extension is always `${publisher}.${name}`"; `engines` "Cannot be `*`", with `^0.10.5` as its example; `sponsor` as "an object with a single property `url`" ([VS Code: extension manifest](https://code.visualstudio.com/api/references/extension-manifest)).
- `version` and the order of versions: [Semantic Versioning 2.0.0](https://semver.org), rules 9 to 11, and its suggested regular expression (CC BY 3.0), here with each number held to 15 digits.
- The ends of `^` and `~` ranges, `-0` included, and npm's own treatment of prereleases, which section 14 departs from: [node-semver](https://github.com/npm/node-semver#caret-ranges-123-025-004).

**Contributions, commands and code**

- Contributions declared in the manifest and attached by id; menus pointing at commands; settings, which VS Code describes with "a superset of JSON Schema" and which here are a closed set of five types instead, so that a phone can draw every one: [VS Code: contribution points](https://code.visualstudio.com/api/references/contribution-points).
- `when` conditions, with `!`, `&&`, `||`, `==`, `!=` and parentheses, a subset of VS Code's operators, over keys the app knows; VS Code's own keys are its editor's, these are Songstress's ([VS Code: when clause contexts](https://code.visualstudio.com/api/references/when-clause-contexts)).
- The interface an extension asks the host to draw, with the host's own controls: a tree with nodes asked for when opened (`TreeDataProvider.getChildren`), a quick pick of one or several (`showQuickPick`, `canPickMany`), an input box (`showInputBox`), a message with buttons (`showInformationMessage(message, ...items)`), and a status bar item of text, an icon, a tooltip and a command (`createStatusBarItem`) ([VS Code: tree view](https://code.visualstudio.com/api/extension-guides/tree-view), [VS Code API: window](https://code.visualstudio.com/api/references/vscode-api#window)). Here each is data, which a phone draws natively too, and a pick or an input hands its answer to a command instead of to a promise.
- No start-up activation: VS Code derives activation from what is contributed since 1.74, and asks for `*` "only when no other activation events combination works" ([VS Code: activation events](https://code.visualstudio.com/api/references/activation-events)).
- Registration that gives back a disposable: `registerCommand(…): Disposable` ([VS Code API](https://code.visualstudio.com/api/references/vscode-api)).
- Typed settings a person fills in, `required` among them; a 512 by 512 PNG icon; at most six screenshots (Raycast recommends three, the official list here asks for three); a job's interval, whose "minimum value is 1 minute" ([Raycast: manifest](https://developers.raycast.com/information/manifest), [Raycast: preparing for the store](https://developers.raycast.com/basics/prepare-an-extension-for-store)).
- Interface sent as a tree of the host's own components, List, Grid, Detail and Form, that the host "renders … to our native UI" ([Raycast: user interface](https://developers.raycast.com/api-reference/user-interface)); asking the host what it can do, as Raycast's `environment.canAccess` and VS Code's `env.uiKind` do ([Raycast: environment](https://developers.raycast.com/api-reference/environment)).
- Images with their sizes stated in the manifest: the web app manifest's image resources and their `sizes` ([W3C: Web Application Manifest](https://www.w3.org/TR/appmanifest/)).

**Permissions**

- A reason with each permission: Figma's `networkAccess.reasoning`, "why your plugin needs to access the allowed domains", and its `allowedDomains`, where `*` may stand for subdomains ([Figma: manifest](https://developers.figma.com/docs/plugins/manifest/)). Here a reason is always required and a bare `*` is never allowed.
- Hosts named by pattern, Chrome's `host_permissions` ([Chrome: declare permissions](https://developer.chrome.com/docs/extensions/develop/concepts/declare-permissions)); an update that asks for more waits for a person, as in Chrome, where "the extension will be disabled until the user accepts the new permission" ([Chrome: permission warnings](https://developer.chrome.com/docs/extensions/develop/concepts/permission-warnings)).
- The private and loopback blocks of `network.local`, and the blocks left out (link local `169.254.0.0/16`, shared address space `100.64.0.0/10`): the [IANA IPv4 Special-Purpose Address Registry](https://www.iana.org/assignments/iana-ipv4-special-registry/iana-ipv4-special-registry.xhtml) (RFC 1918, RFC 1122, RFC 3927, RFC 6598).

**Reading and checking a manifest**

- JSON: [RFC 8259](https://www.rfc-editor.org/rfc/rfc8259). Names in an object "SHOULD be unique", and with repeats the behaviour of software "is unpredictable": refused here. A parser "MAY ignore" a byte-order mark: refused here. JSON exchanged between systems "MUST be encoded using UTF-8", and an unpaired surrogate makes behaviour "unpredictable": both refused. Limits on numbers are allowed: a number no IEEE 754 double holds is refused.
- Pointers: [RFC 6901](https://www.rfc-editor.org/rfc/rfc6901), `~0` for `~` and `~1` for `/`.
- The schema: [JSON Schema 2020-12, validation](https://json-schema.org/draft/2020-12/json-schema-validation) (a string's length is "the number of its characters"; a `pattern` is an ECMA-262 expression and "not implicitly anchored"; an `integer` is "any number with a zero fractional part") and [core](https://json-schema.org/draft/2020-12/json-schema-core) (when two values are equal, for `uniqueItems`, `enum` and `const`; expressions with Unicode support).
- `TEXT_UNSAFE`: Unicode's `Default_Ignorable_Code_Point` property in [DerivedCoreProperties.txt](https://www.unicode.org/Public/UCD/latest/ucd/DerivedCoreProperties.txt) (Unicode 18.0.0), less what scripts and emoji need.
- Host names: labels may begin with a letter or a digit ([RFC 1123](https://www.rfc-editor.org/rfc/rfc1123), section 2.1).

**The official list**

- The publisher `songstress` kept for Songstress's own extensions, from the official list alone: the decision recorded in the foundation handoff, item 2, after Obsidian, whose plugin `id` "can't contain `obsidian`" ([Obsidian: submit your plugin](https://docs.obsidian.md/Plugins/Releasing/Submit+your+plugin)), and Zed, whose extension ID must "not include the words `zed` or `extension`" ([Zed: extension prerequisites](https://zed.dev/docs/extensions/publishing/prerequisites)). Here only the publisher `songstress` itself is kept, and the official list may carry it.
- Licences by their [SPDX identifiers](https://spdx.org/licenses/); every one the list accepts is approved by the Open Source Initiative.
- A GitHub owner's name: "alphanumeric characters and dashes", not starting or ending with a dash, at most 39 characters ([GitHub Docs](https://docs.github.com/en/enterprise-cloud@latest/admin/managing-iam/iam-configuration-reference/username-considerations-for-external-authentication)). The rule for a repository's name (letters, digits, `.`, `-`, `_`, at most 100) follows what GitHub's forms accept; no page of GitHub's documentation was found that states it.
