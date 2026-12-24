# Codex Pets

A pet in the Codex pet format keeps you company in Songstress and plays what your music does. Two dogs come with it, Prince and Reyna, and you can add a pet of your own.

<p>
  <img src="docs/previews/prince-running.gif" width="144" alt="Prince trotting while a song plays" />
  <img src="docs/previews/reyna-waving.gif" width="144" alt="Reyna waving at a new song" />
  <img src="docs/previews/prince-jumping.gif" width="144" alt="Prince jumping at a song you like" />
</p>

## What it does

- **Above the app**, in the web and desktop apps, your pet stands in a small box you move by its name tag. It plays what your music does:

  | When | It plays |
  |---|---|
  | A song plays | `running` |
  | You pause, or nothing plays | `idle` |
  | A new song starts | `waving`, once, then back |
  | You like the song playing | `jumping`, once, then back |
  | A song is loading | `waiting` |
  | A song can't play | `failed`, once, then `idle` |

- **In the player** of the web and desktop apps, your pet idles beside the controls. Select it to open the Pets page.
- **The Pets page**, in the sidebar (the Library tab on a phone), lets you choose your pet, each one moving, set its size (Small, Medium, Large), show or hide it above the app, add a pet of your own, and remove one you added.

What you choose is yours: other members choose their own, and your choice follows you to each of your devices. On a phone the Pets page is all there is: the phones draw nothing above the app and no pet in the player.

## Install it

You need to be your server's admin.

1. In Songstress, open **Manage ▸ Extensions** and choose **Browse extensions**.
2. Pick **Codex Pets** and choose **Install**.
3. Songstress shows everything it asks to do. Tick what it may do, then turn it on.

Each member then says yes to it for themselves (it asks to know what they play), and **Pets** appears in their sidebar.

It began as `pacholoamit.codex-pets` in a repository of its own. To a server that's a different extension: if you have it, remove it and install this one, then choose your pet again. What you chose and the pets you added there don't carry over.

## What it asks for, and why

| Permission | Why |
|---|---|
| `storage` | To keep which pet you chose, its size, whether it shows, and the pets you add (your own files, which only you are shown). |
| `listening.read` | To know when your music plays, pauses, changes, loads or fails, and when you like a song, so your pet can react. |

It asks for no network: nothing leaves your server. While you listen privately Songstress tells it nothing, and your pet rests.

## Add a pet of your own

A pet in the Codex pet format is two files:

- `spritesheet.webp`: a WebP of **1536 x 1872** pixels, 8 columns by 9 rows of 192 x 208 cells. The rows, top to bottom, are `idle` (6 frames), `running-right` (8), `running-left` (8), `waving` (4), `jumping` (5), `failed` (8), `waiting` (6), `running` (6) and `review` (6).
- `pet.json`: its `id`, `displayName`, `description`, `spritesheetPath` and `spriteVersionNumber` (1).

On the Pets page, choose **Add a pet** and pick both files at once. The pet takes its name from `pet.json`; without one, Songstress asks you for it. A file that isn't a WebP of that size is refused, with what's wrong. Your pets are kept in your own part of the extension's files and only you see them. **Remove** takes one away again.

`running-right` and `running-left` aren't played: an app doesn't tell an extension whether you went to the next song or the previous one. `review` plays on the Pets page.

## The pet format

The pet format is the one [Codex](https://openai.com/codex) uses for its pets. This extension isn't affiliated with or endorsed by OpenAI. Prince and Reyna were drawn for Songstress and are released with this extension under its licence.

## Working on it

From the repository's root (its README says how to set it up):

```sh
pnpm dev extensions/codex-pets                    # builds it and installs it on your server for you alone, again on every save
pnpm exec vitest run extensions/codex-pets        # its tests, against the SDK's mock host
pnpm exec songstress pack extensions/codex-pets   # the package its release carries
```

| Path | What it is |
|---|---|
| `songstress.json` | The manifest: what the extension adds, and each permission with its reason |
| `assets/prince/`, `assets/reyna/` | The two pets, each its `pet.json` and `spritesheet.webp` |
| `src/server.ts` | The server entry: the Pets page (`page.tsx`), the status item (`status.ts`), the page's commands (`commands.ts`, `upload.ts`) |
| `src/client.ts` | The client entry: the pet above the app (`overlay.tsx`), which plays what `mood.ts` says |
| `src/format.ts` | The Codex pet format: the sheet, its rows and their frame times |

Its history before it was official is in [pacholoamit/songstress-codex-pets](https://github.com/pacholoamit/songstress-codex-pets), up to `52fcec5`.

This extension is MIT (`LICENSE`).
