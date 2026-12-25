# Data and the app (API 0.1.14)

A member's library changed in their name, more read on either side, the player asked, the app's events, files and
uploads, songs asked for, a request's digests. Ask for `"songstress": "^0.1.14"`. SPEC §7 (client hooks), §8
(permissions), §9 (the namespaces, "Files") and §10 (`upload`) are the whole of it.

## Whose yes

Each call about a member needs the admin's grant AND that member's own yes; an admin's grant never stands in.
Members say yes to six, each apart: `listening.read` (plays as they happen, what they play now, their marks, the page
they have open), `listening.history` (their past: `history`, `top`, a list by play count), `listening.playlists`
(their private playlists), `library.write` (changes in their name), `library.acquire` (songs asked for in their name),
and from 0.1.18 `player.control` (their player, below; before, the admin's grant was everyone's).
On the server name the member with `{ userId }`; in an app the member is the one signed in and is never named.
From API 0.1.18 a yes is to the reason and the hosts of the version it was said to (SPEC §8). Another reason or
another host: the yes holds and the member is shown the change. The first host ever (no `network` when they said yes):
a yes to a `listening` permission pauses, `host.permissions({ userId })` says `ask-member`, and nothing of theirs is
told or answered until they say it again. Handle it as a yes not given: say so, with a button to
where they allow it, `{ type: 'navigate', to: { extension: 'privacy' } }`.
What a member plays while listening privately is never told to an extension: not in `history` or `top`, `now` is
`null` while it is on, no play hook or `scrobble` provider hears it, and `onAcquired` names no member then.
The song playing is what a member plays: a status item's, an overlay's and a now-playing panel's context hold `song`
only with `listening.read` and that member's yes, never in private listening; with `library.read` alone they draw with
no song (from 0.1.14; before it `library.read` was enough for a status item). Draw something, or `null`, without it.

## Calls

- **Writes, server only**: `library.setFavorite`, `setRating`, `createPlaylist`, `updatePlaylist`, `addToPlaylist`,
  `removeFromPlaylist`, `movePlaylistSong` (`{ from, to, songId }`: a playlist changed meanwhile is refused),
  `deletePlaylist`. The member's own playlists only, never a smart one; 200 songs or marks a call, 60 changes a
  minute. A change is told to every other extension's hooks, never back to yours (no loop of your own making).
- **Reads, either side**: `library.listSongs`, `listAlbums`, `listArtists` (`ListOptions`: `sort`, `order`, `query`,
  `genre`, years, `liked`; `recentlyAdded` is "added lately"), `listGenres`, `listPlaylists` (pages: `items`,
  `total`, `nextOffset`), `getLyrics` (what the library holds; never a lookup); `listening.history` (newest first,
  `before` = the page's `next`), `listening.top(kind, { period })`, `listening.now`. 300 a minute about one member; pages of the catalogue and lyrics 300 a minute.
  From client code these lists, lyrics, history, top lists and files read are twenty at once, then four a second,
  two waiting at once; one past either waits its turn (API 0.1.17), so `Promise.all` of many lists is fine, each with 20
  seconds from when it was asked. A shared smart playlist read with `{ userId }` uses that member's marks only with their yes to
  `listening.read` and `listening.history` too; otherwise no one's.
- **The player, client code** (`player.control`, each member's own yes from 0.1.18): `play`, `pause`, `next`, `previous`, `seek`, `setVolume`,
  `setShuffle`, `setRepeat` and `queue.add` act on this device's own player at any time (a sleep timer pauses).
  `playSongs`, `queue.remove`, `move`, `clear` (what is still to come only) and `ui.navigate` go only right after a
  person's press on something of yours (one press: one `playSongs` or `ui.navigate`, ten queue changes), and
  `playSongs` with no press only on an EMPTY queue, never over a paused song or a queue that ended: to start music
  after one ended, `queue.add(ids)` then `player.next()`. In a Jam, or while the app follows another device, every
  one of these waits for a press. A press is the command a person ran or their answer in the app's own dialog (a yes,
  a pick, an input, an upload); a command code runs itself is none, and a later command of a chain (`invoke`) rides
  what is left of the first one's. Five changes a second (the volume twenty); `queue.add` with no press 500 songs a
  minute (right after a press, one of its ten asks), and never past 2,000 still to come; `getState` and `queue.get` 64 at once, then ten a second together
  (`limit-exceeded`). Else `not-available`: never queue silently instead, say so. While the member listens privately, `getState` and `queue.get` are `not-available` and
  no player hook fires. `QueueState`'s places are in play order.
- **Files, both sides** (`storage`; on the server the last argument is required: `{ userId }`, or
  `{ everyone: true }` for the extension's own part, every member's to see): `storage.files.list`, `read` (1 MiB), `write` (512 KiB from code), `delete`; 64 MiB,
  500 files and 268 megapixels of images a part; 300 writes and deletes a minute in a part, 300 reads and lists a minute for each member (server
  code's too). A name ends as what the file is (`.png .jpg .jpeg .webp`, `.json`, `.txt .csv .m3u .m3u8 .lrc
  .xspf`) and the bytes must be that, or it is refused. An image is an image source and a sprite's: `{ file: name }`,
  served to its member alone. A Canvas cannot draw one: a member's own picture plays as a `Sprite`.
- **`upload` action**: `{ type: 'upload', accept: ['image', 'json'], folder, many, command }`: the person picks a
  file (with `many`, up to four; 8 MiB each), the app keeps each in their part as `folder` and the file's own name,
  cleaned (`Prince.webp` into `pets` is `pets/prince.webp`), replacing a file of that name, then runs `command` with
  `source: 'upload'`, the names in `answer`, the files in `context.files`. One that is not what its name says is
  refused, and then none is kept and nothing runs. Your code never holds the bytes, and never chooses the names: two
  uploads of `spritesheet.webp` into one folder replace each other, so give each upload a folder of its own (a new
  `pets/<id>` in the action each time the page renders) and read what was kept from `answer`.
- **Songs asked for, server only** (`library.acquire`): `library.acquire(songs, { userId })`, 1 to 50, on the member's
  daily limit and the extension's own (two asks a minute, 100 songs a day a member, admins too), shown in Activity as
  theirs; `onAcquired` tells when one came in.
- **Digests, server only, no permission**: `net.sha256(data)`, `net.hmacSha256(key, data)`, hex: a webhook's signature.
- **Client hooks**: `onPlaybackState` (`waiting`, `ended`, `failed`), `onShuffleChange`, `onRepeatChange`,
  `onLyricsLine`, `onNavigate` (`Place`: by kind and id, never typed text), `onAppearanceChange`, `onVisibilityChange`,
  `onConnectionChange`, `onFavorite`. They observe, paced by the app: a burst comes as its newest value.

## Testing

`createMockHost({ library, player })`: `library` seeds songs, playlists (`ownerId`, `songIds`, `smart`), plays, top
lists, `now`, each member's `yes` (left out: every member said yes to all) and `dailyAdds`, and from 0.1.18 each
member's `favorites` (`song:s1`) and the server's `users`. From 0.1.18 `getSong` and the other reads by id (null when
none), `search` and `users` answer from that seed as the server does, and a list keeps its `query`, `genre`, years
and `liked`, ordered by its `sort`; an `answers` entry still wins. `player` seeds this
device's queue, `index`, `playing` and the `library` songs `playSongs` may name. Read back `host.library` (favourites,
ratings, playlists, `asked`), `host.player`, `host.navigated` (`ui.navigate`'s pages, and a pressed `navigate`
action's), `host.files(userId)`. `host.press()` is a person's press (`host.run` is one, and so is a mounted control's
use that client code hears); a pressed `play` or `queue` action, and the code's own asks of the player, change
`host.player` and tell its hooks as an app does, in its order (`onTrackChange`, `onPlay` or `onPause`,
`onVolumeChange`, `onQueueChange`, `onShuffleChange`, `onRepeatChange`, `onSeek`, or from 0.1.18 `onProgress` for a
move too small to be a seek while it plays; while the member listens privately, from 0.1.18, `getState` and
`queue.get` answer `not-available`, counted; `next` from the last song goes to
the first, as the app's Next); `host.upload(command, files, { folder })` carries out an upload action. `net.sha256` and
`net.hmacSha256` answer as the server does. The mock is held to the apps' own tables (`testdata/data/` in the package).
Its file store reads a PNG's size alone: a JPEG or a WebP is kept with no `width` or `height`, where the server
measures each. Code that judges an uploaded image by its size is tested with the size the server would tell laid
over what `host.files()` kept, the command then run with those files as `context.files`.
