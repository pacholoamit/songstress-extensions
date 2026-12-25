# Surfaces (API 0.1.13)

Places beyond a page and a panel, and what code says of them. Ask for `"songstress": "^0.1.13"`. SPEC §5
(`sidebar`, `overlays`, `context`, `views[].inApp`) and §10 ("Surfaces", "Views") are the whole of it.

## Declared

- **`contributes.sidebar`**: up to five entries in the sidebar's Extensions section (the Library tab on a phone), each
  naming exactly one of `page`, `view`, `command` (`SIDEBAR_TARGET`), with `order`, `icon` and `when`. A page's or a
  view's `sidebar: true` and `menus.sidebar` still make entries; the app lists the declared ones first, five in all.
- **`contributes.overlays`**: up to four boxes above the app's pages, `size` 96 by 64 to 480 by 360 points, drawn from
  components (`render`) or an in-app view (`view`; `OVERLAY_CONTENT`). `interactive` lets it take a press; left out it
  is a decoration. The person places it and hides it; code never shows one the person hid. The phones draw none, by
  design (`client.capabilities.overlays` is false there, and a `ui.overlays` call shows nothing and does not fail for it), none
  at a phone's width: what a phone must show of the same idea is a server page, or a server panel on Home or on an
  album's, an artist's or a playlist's page. The phones draw no status items and no `now-playing` panel either: their
  player is Songstress's own. On the web and the desktop a status item may show a `sprite`.
- **`contributes.context`**: up to a hundred keys (`boolean`, `number`, `string` of 100 characters), read by any `when`
  as `ctx.<key>`.
- **Menus**: `genre/context` (handed `{ name }`), `search/result` (the item; `kind` in its `when`), `overlay/menu`
  (handed `{ overlay }`; `overlay` in its `when`). A menu on a song, an album, an artist or a playlist hands it over
  whole with `library.read` (a playlist only when it is public or, with the member's yes to `listening.playlists`,
  when it is their own or one of the server's shared ones), else its `{ id }`; `null` for a song, an album or an artist
  the library no longer holds. `context.kind` says which of the four it is (API 0.1.18; an older app or server leaves
  it out). In a test, name the menu: `host.run('go', song, { location: 'song/context' })`.

## Set from code

`ui.sidebar.setBadge(id, 3 | 'dot' | null)`, `ui.context.set(key, value)`, `ui.status.set(id, { text, icon, sprite })`
(in place of the status item's renderer, until `null`; drawn on the web and the desktop, kept and never drawn on a
phone), `ui.overlays.show(id)` / `hide(id)`, and an overlay's renderer with `ui.overlays.register(id, render)` (a
panel's tree, 60 nodes at most). The server entry sets them for a member
(`{ userId }`) or for every member, said in words (`{ everyone: true }`; a call with neither answers `invalid`): kept by
the server, across a relaunch. Client code sets them on its own
device, in memory, while its code runs there. Over the caps (`SURFACE_CAPS`) a call answers `limit-exceeded`.

## An overlay that follows the player

An overlay of client code is mounted, as a page is, and mounted afresh whenever the app starts the code again, in
the middle of a song too. Its component reads the player with `usePlayer()` and the person's choice with
`useStored()` each time it mounts, and hears a moment (a like) through a hook inside `useEffect`: the example is in
[components.md](components.md), "Following the player". Never a module variable top-level hooks fill, and no
`ui.refresh({ overlay })` at its start: the app draws it each time it shows.

## An in-app view

`views: [{ id, title, path: 'dist/views/<name>.html', inApp: true }]`. Write `src/views/<name>.html` (markup, no
script: the app keeps only `VIEW_MARKUP`), `src/views/<name>.css` (use `var(--songstress-text)` and the other
`VIEW_TOKENS`) and `src/views/<name>.ts`, which imports `songstress/view`:

```ts
import { on, update } from 'songstress/view'

on('message', (event) => update('title', { text: String((event.data as { title?: string }).title ?? '') }))
```

`songstress build` makes the three one file. The code hears no hooks: client code hears them and posts to the view with
`songstress.ui.views.post(view, message)`. Pictures come by `update(id, { image: { asset } })` or a cover, never an
address. No `text-security` in its style: an app draws no view that dresses a field as a password box. `check`
warns `VIEW_STRIPPED`, `VIEW_LEFT_OUT` (a `<link>`, a `<meta>` or a `<title>` of the page's head: a view keeps the head's
`<style>` and what is inside `<body>`), `VIEW_TOO_HEAVY`, `VIEW_TOO_LARGE`, `VIEW_MISSING`, `VIEW_TEXT_SECURITY`.

## Testing

`host.surface(userId?)` is what code set; `host.mount('overlay', id)` mounts an overlay; `openView({ html })`, before the
view's code is imported, holds a view as the frame does (`click`, `type`, `send`, `draw`, `element(id)`); each, and
client code's `ui.views.post` to it (0.1.18), resolves once what the code changed is applied, never on a clock. A
change the code makes later on its own is waited for with `view.subscribe(changed)` (0.1.18), or in one line with
`await view.until((view) => ...)` (0.1.18), as a mounted target's `subscribe` and `until`. The starter's `overlay` and `view` templates have each.
