<p align="center">
  <img src="assets/readme/songstress.png" width="96" height="96" alt="The Songstress app icon" />
</p>

<h1 align="center">Songstress Extensions</h1>

<p align="center">
  <b>More music. Your colours. Your code.</b><br />
  The official extensions for <a href="https://songstress.app">Songstress</a>: more places to find music, thirteen themes, a pet, and a course in building your own.<br />
  Nothing here is built in. Your server installs what you choose, and you can build your own.
</p>

<p align="center">
  <a href="https://github.com/pacholoamit/songstress-extensions/actions/workflows/ports.yml"><img src="https://github.com/pacholoamit/songstress-extensions/actions/workflows/ports.yml/badge.svg" alt="The ports check on main" /></a>
  <a href="#music-sources"><img src="https://img.shields.io/badge/music%20sources-6-e50043" alt="Six music sources" /></a>
  <a href="#themes"><img src="https://img.shields.io/badge/themes-13-ff464a" alt="Thirteen themes" /></a>
  <a href="sdk/README.md"><img src="https://img.shields.io/badge/SDK-MIT-4c4c58" alt="The SDK is MIT licensed" /></a>
</p>

<p align="center">
  <a href="https://songstress.app">songstress.app</a> &nbsp;•&nbsp;
  <a href="#install-an-extension">Install</a> &nbsp;•&nbsp;
  <a href="#music-sources">Music sources</a> &nbsp;•&nbsp;
  <a href="#themes">Themes</a> &nbsp;•&nbsp;
  <a href="#codex-pets">Codex Pets</a> &nbsp;•&nbsp;
  <a href="#playground">Playground</a> &nbsp;•&nbsp;
  <a href="#build-your-own">Build your own</a> &nbsp;•&nbsp;
  <a href="#working-in-this-repository">Contribute</a>
</p>

<br />

<p align="center">
  <img src="assets/readme/extensions.png" width="100%" alt="The icons of eighteen of the official extensions: five music sources and thirteen themes" />
</p>

## Install an extension

1. In Songstress, open **Manage ▸ Extensions**. Only admins see it.
2. Choose **Browse extensions**, pick one, and choose **Install**.
3. Songstress shows everything it asks to do. Tick what it may do, then turn it on. Nothing runs before you've seen it.

**Rather use a link?** Choose **Add an extension**, paste `github.com/pacholoamit/songstress-extensions`, and pick the one you want. A `.songstress` file from a release works too.

**Themes** are installed the same way. Once an admin installs one, everyone on the server can choose it in **Settings ▸ Appearance**.

## Music sources

Each one adds a catalogue to Search and opens its links. Songstress's own sources keep working beside them.

| | Extension | What it adds | Licence |
|:-:|---|---|---|
| <img src="extensions/apple-music/assets/icon.png" width="44" height="44" alt="" /> | **Apple Music**<br /><sub>`songstress.apple-music`</sub> | Search Apple Music beside iTunes, open its links, and follow its charts and playlists. It suggests songs like yours, once you turn that on, and adds each song's ISRC, and synced lyrics with your own Media User Token. | LGPL-3.0 |
| <img src="extensions/spotify-web/assets/icon.png" width="44" height="44" alt="" /> | **Spotify Web**<br /><sub>`songstress.spotify-web`</sub> | Search Spotify's web catalogue beside Songstress's Spotify, open its links, `spotify:` ones too, and follow its charts and playlists. It suggests songs like yours, once you turn that on, and fills in each track's ISRC and Deezer id. | LGPL-3.0 |
| <img src="extensions/soundcloud/assets/icon.png" width="44" height="44" alt="" /> | **SoundCloud**<br /><sub>`songstress.soundcloud`</sub> | Search tracks, sets and artists, and open them from a link. It suggests songs like yours, once you turn that on, and can acquire a track's AAC stream, off until an admin turns it on. | LGPL-3.0 |
| <img src="extensions/jiosaavn/assets/icon.png" width="44" height="44" alt="" /> | **JioSaavn**<br /><sub>`songstress.jiosaavn`</sub> | Search songs, albums, playlists and artists in the languages you choose, follow its charts and playlists, and find songs like yours. It can stream a song to try it and acquire it in five AAC qualities, both off until an admin turns them on. | LGPL-3.0 |
| <img src="extensions/genie-music/assets/icon.png" width="44" height="44" alt="" /> | **Genie Music**<br /><sub>`songstress.genie-music`</sub> | Search Genie Music's songs, albums and artists, and follow its charts and its editors' playlists as playlists of your own. | MIT |
| <img src="extensions/melon-music/assets/icon.png" width="44" height="44" alt="" /> | **Melon Music**<br /><sub>`songstress.melon-music`</sub> | Search Melon's songs, albums and artists, and open its links. It can bring lyrics to songs that have none, once an admin turns that on. | MIT |
| <img src="extensions/home-music-server/assets/icon.png" width="44" height="44" alt="" /> | **Home Music Server**<br /><sub>`songstress.home-music-server`</sub> | For Jellyfin: search and open the music on your own server, with a shelf on Home of what's new there. It can acquire songs as their original files, play them in radio, and bring their lyrics, each off until an admin turns it on. | MIT |

The four LGPL-3.0 sources are ports from Songstress's earlier extension system; each folder's `NOTICE` names their original authors. Genie Music and Melon Music were written anew, each from its service's own pages, and the source for Jellyfin from Jellyfin's API description.

**Bugs Music isn't here.** Bugs answers a server's ordinary request with a check meant for a browser. An extension doesn't get round one, so this one couldn't be written.

## Themes

A theme recolours all of Songstress, the player included. Every look passes the readability rules the apps hold themselves to: words at 4.5:1 or better on every surface, over any album cover. Songstress's logo, Wrapped and share cards always stay its own.

Each picture is Songstress's Home with the theme installed, its looks side by side from left to right.

**From palettes you know**

<table>
  <tr>
    <td width="50%" valign="top"><img src="assets/readme/themes/catppuccin.webp" alt="Songstress's Home in Catppuccin's four looks, from left to right Latte, Frappé, Macchiato and Mocha" /><br /><img src="extensions/catppuccin/assets/icon.png" width="20" height="20" alt="" /> <b>Catppuccin</b><br /><sub>Latte, Frappé, Macchiato and Mocha</sub></td>
    <td width="50%" valign="top"><img src="assets/readme/themes/dracula.webp" alt="Songstress's Home in Dracula on the left and Alucard on the right" /><br /><img src="extensions/dracula/assets/icon.png" width="20" height="20" alt="" /> <b>Dracula</b><br /><sub>Dracula, and Alucard for light</sub></td>
  </tr>
  <tr>
    <td width="50%" valign="top"><img src="assets/readme/themes/nord.webp" alt="Songstress's Home in Nord's Polar Night on the left and Snow Storm on the right" /><br /><img src="extensions/nord/assets/icon.png" width="20" height="20" alt="" /> <b>Nord</b><br /><sub>Polar Night, and Snow Storm for light</sub></td>
    <td width="50%" valign="top"><img src="assets/readme/themes/gruvbox.webp" alt="Songstress's Home in Gruvbox dark on the left and light on the right" /><br /><img src="extensions/gruvbox/assets/icon.png" width="20" height="20" alt="" /> <b>Gruvbox</b><br /><sub>Dark and light</sub></td>
  </tr>
  <tr>
    <td width="50%" valign="top"><img src="assets/readme/themes/tokyo-night.webp" alt="Songstress's Home in Tokyo Night on the left and Tokyo Night Light on the right" /><br /><img src="extensions/tokyo-night/assets/icon.png" width="20" height="20" alt="" /> <b>Tokyo Night</b><br /><sub>Night, and Light for the day</sub></td>
    <td width="50%" valign="top"><img src="assets/readme/themes/rose-pine.webp" alt="Songstress's Home in Rosé Pine's three looks, from left to right Main, Moon and Dawn" /><br /><img src="extensions/rose-pine/assets/icon.png" width="20" height="20" alt="" /> <b>Rosé Pine</b><br /><sub>Main and Moon, and Dawn for light</sub></td>
  </tr>
  <tr>
    <td width="50%" valign="top"><img src="assets/readme/themes/solarized.webp" alt="Songstress's Home in Solarized dark on the left and light on the right" /><br /><img src="extensions/solarized/assets/icon.png" width="20" height="20" alt="" /> <b>Solarized</b><br /><sub>Dark and light</sub></td>
    <td width="50%" valign="top"><img src="assets/readme/themes/one.webp" alt="Songstress's Home in One Dark on the left and One Light on the right" /><br /><img src="extensions/one/assets/icon.png" width="20" height="20" alt="" /> <b>One</b><br /><sub>One Dark and One Light</sub></td>
  </tr>
  <tr>
    <td width="50%" valign="top"><img src="assets/readme/themes/everforest.webp" alt="Songstress's Home in Everforest dark on the left and light on the right" /><br /><img src="extensions/everforest/assets/icon.png" width="20" height="20" alt="" /> <b>Everforest</b><br /><sub>Dark and light</sub></td>
    <td width="50%" valign="top"><img src="assets/readme/themes/kanagawa.webp" alt="Songstress's Home in Kanagawa Wave" /><br /><img src="extensions/kanagawa/assets/icon.png" width="20" height="20" alt="" /> <b>Kanagawa</b><br /><sub>Wave, dark only</sub></td>
  </tr>
</table>

**Made for Songstress**

<table>
  <tr>
    <td width="50%" valign="top"><img src="assets/readme/themes/glacier.webp" alt="Songstress's Home in Glacier dark on the left and light on the right" /><br /><img src="extensions/glacier/assets/icon.png" width="20" height="20" alt="" /> <b>Glacier</b><br /><sub>Ice mint on smoky blue-black, and frost for the day</sub></td>
    <td width="50%" valign="top"><img src="assets/readme/themes/studio.webp" alt="Songstress's Home in Studio dark on the left and light on the right" /><br /><img src="extensions/studio/assets/icon.png" width="20" height="20" alt="" /> <b>Studio</b><br /><sub>Graphite with one lime signal light, dark and light</sub></td>
  </tr>
  <tr>
    <td width="50%" valign="top"><img src="assets/readme/themes/nocturne.webp" alt="Songstress's Home in Nocturne" /><br /><img src="extensions/nocturne/assets/icon.png" width="20" height="20" alt="" /> <b>Nocturne</b><br /><sub>Deep indigo lit in saffron, dark only</sub></td>
  </tr>
</table>

Each theme's README lists any colour moved off its palette so that it reads where the apps draw it, and why.

## Codex Pets

| | Extension | What it adds | Licence |
|:-:|---|---|---|
| <img src="extensions/codex-pets/assets/icon.png" width="44" height="44" alt="" /> | **Codex Pets**<br /><sub>`songstress.codex-pets`</sub> | A small dog above the web and desktop app that plays what your music does: it runs while a song plays, waves at a new one, and jumps when you like one. Prince and Reyna come with it, or add a pet of your own in the Codex pet format. Its Pets page is in every app. | MIT |

It began as `pacholoamit.codex-pets` in a repository of its own. To a server that's a different extension: remove it, install this one, and choose your pet again.

## Playground

| | Extension | What it adds | Licence |
|:-:|---|---|---|
| <img src="extensions/playground/assets/icon.png" width="44" height="44" alt="" /> | **Playground**<br /><sub>`songstress.playground`</sub> | Learn to build extensions inside Songstress, in 92 short lessons. Each explains one part of the SDK, runs it live, shows the code that runs it, and checks itself when you do what it asks. Your progress is kept for you and follows you to every device. | MIT |

<p align="center">
  <img src="extensions/playground/assets/screenshots/buttons.webp" width="100%" alt="Playground's Buttons lesson: a live example, what to do, and its code" />
</p>

The code of every lesson is in [`extensions/playground/src/lessons/`](extensions/playground/src/lessons), beside the test that walks it: small, working examples to start from.

## Build your own

New to extensions? Install [Playground](#playground) and learn by trying each part. Its last track covers the steps below: tests, the check, the listing and a release.

An extension is a folder with a manifest, `songstress.json`, and the code or colours it names. You keep yours in your own GitHub repository and never need to add it here.

### From idea to listed, in five steps

**1. Start it**

```sh
npm create songstress-extension@latest
```

It asks for a name, an id (`your-github-name.my-extension`) and a category, then writes a working extension: a manifest that passes its check, a typed entry, tests, and the workflows that check and release it. To start a theme instead, add `-- --theme`: a dark and a light look, with nothing to build.

**2. Run it on your own server, live**

```sh
cd my-extension
export SONGSTRESS_SERVER=http://music.local:8090   # your Songstress server
export SONGSTRESS_EMAIL=you@example.com            # an admin of it
export SONGSTRESS_PASSWORD=...                     # or SONGSTRESS_TOKEN, an admin's session
npx songstress dev
```

`dev` builds your extension and installs it on your server as a development install that only you can see. Every time you save, it installs it again. Its log streams to your terminal.

**3. Test it without a server**

```sh
npm test
```

Your tests run against `songstress/testing`, a stand-in Songstress: fire a hook, run a command, call a provider, and see every call your code made. The [SDK's guide](sdk/README.md#test-it) has an example.

**4. Check it and release it**

```sh
npx songstress check                     # what a server checks when it installs it
npx songstress check --profile listing   # what the Marketplace asks on top
git tag v0.1.0 && git push --tags        # the release workflow attaches <id>-0.1.0.songstress
```

Anyone can now install it from your repository's link.

**5. List it**

Submit your repository at [songstress.app/extensions/submit](https://songstress.app/extensions/submit). A person reviews it, then it's listed in the Marketplace.

### What an extension can add

| | |
|---|---|
| **Music providers** | Search, lookups and links, lyrics, artwork, metadata, scrobbling, recommendations, playback and downloads. Each one joins Songstress's own and never replaces it. |
| **Hooks** | React to what happens, like a song starting (`onPlay`) or a play counting (`onScrobble`). |
| **Commands and settings** | Buttons and settings that Songstress draws for you. |
| **Screens** | Pages, panels, menu entries, status items in the player, questions and notices. You declare them, and every Songstress app draws them natively. |
| **Client code** | Code that runs inside the apps, in a sandbox. |
| **Themes** | Colours for all of Songstress, as data, with no code at all. |

### Safe by design

- Server code runs in your server's extension host, in a sandbox: the JavaScript language, timers, `console.log` and the `songstress` API, and nothing else. There's no Node and no `fetch`.
- It reaches the network only through `songstress.net.fetch`, and only to the hosts its manifest names.
- Every permission carries the reason you wrote for it, and an admin sees each one before anything runs.
- Hold your compiler to the same rules: with `"types": ["songstress/sandbox"]` in `tsconfig.json`, `fetch`, `process` and the DOM don't compile.

### The `songstress` command

| Command | What it does |
|---|---|
| `songstress check` | Checks every manifest in the folder as a server does when it installs one, holds each theme to the readability rules, and names its release |
| `songstress build` | Builds each entry under `src/` into one script under `dist/` |
| `songstress pack` | Builds, then writes the package a release carries, `<id>-<version>.songstress` |
| `songstress dev` | Installs it on your own server for you alone, again on every save, and streams its log |

### Learn more

- [The SDK's guide](sdk/README.md): the API, the stand-in Songstress for tests, and the command.
- [The specification](sdk/SPEC.md): the manifest field by field, hooks, permissions, the API, screens, providers, themes and listing.
- Small extensions to read: [`extensions/genie-music/`](extensions/genie-music) for a music source, [`extensions/glacier/`](extensions/glacier) for a theme, and [`sdk/examples/tunelog/`](sdk/examples/tunelog).
- Questions and problems: [issues](https://github.com/pacholoamit/songstress-extensions/issues).

## Working in this repository

This is for changes to the official extensions. You need Node 24.3 or later and pnpm 9 (`corepack enable` gives you pnpm).

```sh
git clone https://github.com/pacholoamit/songstress-extensions.git
cd songstress-extensions
pnpm install
pnpm verify          # types, lint, tests and every manifest's check: exactly what CI runs
```

To work on one against your own server:

```sh
cp .env.example .env             # your server, and an admin's email and password (or a session token)
pnpm dev extensions/soundcloud   # builds it, installs it for you alone, again on every save
```

To pack one exactly as its release would: `pnpm exec songstress pack extensions/soundcloud`.

**A new official theme:** copy a theme's folder (`extensions/glacier/` is a good start), give it a new id and name in `songstress.json`, and change the colours in `themes/`. Colours can be hex, `rgb()` or `hsl()`. `pnpm check` names any pair that doesn't read, and `pnpm dev extensions/<name>` shows it on your server as you go.

### What's where

| Path | What it is |
|---|---|
| `extensions/<name>/` | One extension, whole: its `songstress.json`, its code in `src/` or its looks in `themes/`, `assets/icon.png`, its README and its licence files. Its code imports only from its own folder and from `songstress`, as anyone's extension would (`official.test.ts` holds it to that) |
| `sdk/` | The Songstress extension SDK, carried here until it's on npm |
| `theme/` | The theme engine the apps use. `check` holds every look to it |
| `index/` | Builds and signs the official index |

### Tests

- Each music source's `server.test.ts` runs its providers against the SDK's mock host (`songstress/testing`), given its manifest, and a stand-in service.
- `official.test.ts` checks that every manifest is Songstress's own, passes the install checks, would pass the listing checks once it has its images, and packs the same package every time.
- Playground's tests (`extensions/playground/src/**/*.test.tsx` and `test/`) walk each lesson's steps on the mock host, and hold the course to every part of the SDK (`test/coverage.test.ts`) and to its words (`test/words.test.ts`). After changing a lesson, `pnpm manifest:playground` writes its generated files again.
- `index/*.test.ts` covers the signed index, `publishers.json` as a server reads it, the releases it lists, and the ping to songstress.app.

## Releasing an official extension

Each extension is released on its own, from a tag naming its whole id.

1. Raise the version in its `songstress.json` in a pull request. The `ports` check must pass.
2. Tag the merged commit `<id>@<version>` (for example `songstress.soundcloud@1.2.0`) and push the tag. The `release` workflow packs that folder and publishes a release with its one asset, `<id>-<version>.songstress`. It refuses a tag that doesn't match the manifest. A pre-release version (`1.3.0-beta.1`) is published as a pre-release, which the index never lists.
3. The `index` workflow signs a new index with it, and every server sees the new version.

After a change here that Songstress's own server tests should see, record their packages again: Songstress's `apps/pocketbase/internal/extensions/testdata/README.md` says how.

<details>
<summary><b>The official index</b></summary>

<br />

Every Songstress server reads the signed index from this repository's `index` branch, which holds `index.json` alone: `https://raw.githubusercontent.com/pacholoamit/songstress-extensions/index/index.json`. It's a DSSE envelope signed with Ed25519 (`index/README.md` has its format), listing each version by its package's SHA-256, the block list, and the publishers. Servers trust only the keys built into them, so a change anywhere else can't list anything.

The `index` workflow (`.github/workflows/index.yml`) makes it after every release, whenever `main` changes one of the three files below, every Monday (an index holds for 30 days, so it never lapses), and by hand (Actions ▸ `index` ▸ Run workflow). It lists each extension's three newest full releases, each by its package as its release carries it (`index/cli.ts build`) and dated by its release (`index/releases.ts`). It signs the index with the key the `index` environment holds, reads it back with `index.pub`, commits it to the `index` branch, and tells songstress.app (`index/ping.ts`), which takes it only if its signature holds. The environment gives its secrets to `main` alone.

Besides the releases, it says what three files on `main` say, each changed through a pull request:

- `publishers.json`: the publishers this index vouches for, `[{ "name": "songstress", "verified": true }]`.
- `blocklist.json`: versions every server switches off, each `{ "id", "versions", "sha256", "reason", "at" }`. Leaving out `versions` means every version of the id, and `sha256` names packages whatever their id.
- `marketplace.json`: the ids songstress.app's directory shows. Every listed extension installs either way; one shown there meets the listing rules (`sdk/SPEC.md`, "Listing").

</details>

<details>
<summary><b>Setting up the index, once</b></summary>

<br />

1. On your own machine, never in this repository: `node index/cli.ts keygen ~/songstress-index.pem`. It prints the public key.
2. Put the public key in `index.pub` through a pull request, and give it to the Songstress server (`officialKeys`, in a release before the first index signed with it) and to songstress.app.
3. In Settings ▸ Environments, add an environment named `index`. Its deployment branches and tags: `main` only. Its secrets: `INDEX_SIGNING_KEY`, the whole `.pem` file, and `INDEX_PING_SECRET`, the same value songstress.app holds as `EXTENSIONS_PING_SECRET` (32 characters or more).
4. Run the `index` workflow by hand once.

</details>

<details>
<summary><b>Refreshing the SDK</b></summary>

<br />

`sdk/` is a copy of the Songstress repository's `packages/extensions` (the `songstress` package), made to stand alone: its TypeScript config extends this repository's `tsconfig.base.json`, and its typecheck is plain `tsc`. Until `songstress` is published on npm, an extension built here uses the SDK this copy holds, so refresh it when Songstress's SDK changes (a new API version, a new check). From a checkout of Songstress beside this one:

```sh
SONGSTRESS=../songstress   # the Songstress checkout to take the SDK from
rsync -a --delete --exclude node_modules --exclude dist --exclude .vitest-cache --exclude .turbo \
  --exclude src/fixtures.test.ts "$SONGSTRESS/packages/extensions/" sdk/
rsync -a --delete "$SONGSTRESS/packages/theme/src/" theme/src/
node -e '
const fs = require("node:fs")
const pkg = JSON.parse(fs.readFileSync("sdk/package.json", "utf8"))
delete pkg.devDependencies["@songstress/typescript-config"]
pkg.scripts.typecheck = "tsc --noEmit"
fs.writeFileSync("sdk/package.json", JSON.stringify(pkg, null, 2) + "\n")
const config = JSON.parse(fs.readFileSync("sdk/tsconfig.json", "utf8"))
config.extends = "../tsconfig.base.json"
fs.writeFileSync("sdk/tsconfig.json", JSON.stringify(config, null, 2) + "\n")
'
pnpm install && pnpm verify
```

`theme/` is the theme engine the SDK's `check` carries (`@songstress/theme`): its sources come with the SDK's. `src/fixtures.test.ts` stays in Songstress: it holds the files Songstress's own server tests read, written from Songstress's layout (a bundle that names `../../node_modules`, the starter's view beside the SDK), so it can only pass there.

Those are the copy's only differences from Songstress's: `git diff --stat sdk` should show the SDK's own changes and nothing else. Commit `sdk/` on its own, naming the Songstress commit it came from. Once `songstress` is on npm, `sdk/` goes, and the root's `songstress` devDependency names the published version instead.

</details>

## Licences

This repository has no single licence. Each part carries its own:

| Part | Licence |
|---|---|
| Apple Music, Spotify Web, SoundCloud and JioSaavn | LGPL-3.0-only, ported from Songstress's earlier extension system (each folder's `COPYING`, `LICENSE` and `NOTICE`) |
| Genie Music, Melon Music, Home Music Server, Codex Pets and Playground | MIT (`LICENSE`) |
| The themes | MIT (`LICENSE`), with each palette's own licence, and that of the sign on its icon, in its `NOTICE` |
| `sdk/` and `theme/` | MIT (their `LICENSE`) |
| `index/` | MIT |

The marks of Apple Music, Spotify, SoundCloud, JioSaavn, Genie and Melon belong to their owners. They say which service an extension reads; none of those companies makes or endorses these extensions.

<br />

<p align="center">
  <sub>Made for <a href="https://songstress.app">Songstress</a>, the music server you run at home.</sub>
</p>
