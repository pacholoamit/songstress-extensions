// The extension API, whole: what `songstress` is in each entry.
//
//   import { songstress } from 'songstress/server'   the server entry
//   import { songstress } from 'songstress/client'   the client entry
//   import { songstress } from 'songstress'          code that runs in either
//
// Each namespace says which permission its calls need. A call the manifest
// did not ask for, or that nobody granted, rejects with a SongstressError
// whose code is "permission-denied".

import type { ClientCommands, Commands } from './commands'
import type { ClientStore, Net, Secrets, ServerNet, ServerSettings, ServerStore, Settings, Store } from './data'
import type { ClientHooks, ServerHooks, SharedHooks } from './hooks'
import type { Host, ServerHost } from './host'
import type { ClientLibrary, Library, Users } from './library'
import type { ClientListening, Listening } from './listening'
import type { Player, Queue } from './player'
import type { Providers } from './providers'
import type { SignInRegistry } from './signin'
import type { ClientUi, ServerUi, Ui } from './ui'
import type { Jobs, Routes } from './work'

/** What both entries have. */
export interface SharedApi {
  /** Listening to what happens: the hooks both entries have. */
  hooks: SharedHooks
  /** The handlers of the extension's declared commands. */
  commands: Commands
  /** The renderers of the extension's pages, panels, status items and overlays. */
  ui: Ui
  /** The extension's settings, as Songstress keeps them. */
  settings: Settings
  /** The extension's own small store. Permission `storage`. */
  storage: Store
  /** The only way to the network. Permission `network`. */
  net: Net
  /** What the code runs in (the API version, the side, and on the client the app), and where each permission stands. */
  host: Host
}

/** The API of the server entry: code that runs on the user's own server, in
 * a sandbox, for every member and every app. */
export interface ServerApi extends SharedApi {
  /** What happens on the server, for every member who granted it: plays, favourites, library changes. */
  hooks: ServerHooks
  /** The renderers of the extension's interface, notices and refreshes for one member, and what it sets: status, badges, context keys, overlays. */
  ui: ServerUi
  /** The extension's settings, the server's and, with `{ userId }`, each member's. */
  settings: ServerSettings
  /** The extension's own small store, as a whole and for each member. Permission `storage`. */
  storage: ServerStore
  /** The only way to the network (permission `network`), and the digests a request may carry (none). */
  net: ServerNet
  /** Sealed credentials. Permission `secrets`. */
  secrets: Secrets
  /** One registry for each kind of source the extension adds. Permission `providers`. */
  providers: Providers
  /** The handlers of declared jobs, and starting a run. Permission `jobs`. */
  jobs: Jobs
  /** The handlers of declared routes. Permission `routes`. */
  routes: Routes
  /** The handler of the declared sign-in. Permission `secrets`. */
  signIn: SignInRegistry
  /** Reading the library (permission `library.read`), changing a member's own in their name (`library.write`), and asking for songs in it (`library.acquire`). */
  library: Library
  /** One member's listening: their past and their top lists (`listening.history`), what they play now (`listening.read`). */
  listening: Listening
  /** Reading members' ids and names. Permission `users.read`. */
  users: Users
  /** What the code runs in, and where each permission stands, for one member with `{ userId }`. */
  host: ServerHost
}

/** The API of the client entry: code that runs inside one app, in a sandbox,
 * for the member signed in there, while the app is open. */
export interface ClientApi extends SharedApi {
  /** This device's player, live, while the app is open. */
  hooks: ClientHooks
  /** The extension's own small store and its files: the signed-in member's part. Permission `storage`. */
  storage: ClientStore
  /** The handlers of the extension's commands, and running one of its server commands. */
  commands: ClientCommands
  /** The renderers of the extension's interface, notices in this app, and what it sets here: status, badges, context keys, overlays. */
  ui: ClientUi
  /** This device's player: read, and asked. Permissions `listening.read` and `player.control`. */
  player: Player
  /** This device's queue. Permissions `listening.read` and `player.control`. */
  queue: Queue
  /** Reading the library as the member signed in, through the server. Permission `library.read`. */
  library: ClientLibrary
  /** The listening of the member signed in: their past and their top lists (`listening.history`), what they play now (`listening.read`). */
  listening: ClientListening
}

/** The API of an in-app view's code (`views[].inApp`), which runs in a worker
 * beside the view's own HTML, in one app: `songstress` of `songstress/view`.
 * It is a few members of the client entry's, under the same permissions: the
 * view runs the extension's commands, reads its settings and this device's
 * player, and shows a notice. Client code hands it more with `ui.views.post`. */
export interface ViewApi {
  /** Running one of the extension's commands. */
  commands: Pick<ClientCommands, 'execute'>
  /** Reading the extension's settings. */
  settings: Pick<Settings, 'get'>
  /** This device's player, read. Permission `listening.read`. */
  player: Pick<Player, 'getState'>
  /** A notice in this app. */
  ui: Pick<ClientUi, 'notify'>
  /** What the code runs in. */
  host: Pick<Host, 'info'>
}
