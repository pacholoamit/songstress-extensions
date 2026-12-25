// The mock host of songstress/testing: one object under the key the SDK looks
// for (src/host.ts), which keeps what an entry registers, answers the store,
// the secrets, the settings and `host.info` from memory, and holds each call
// to the manifest it was given.

import type {
  Awaitable,
  ClientHooks,
  CommandContext,
  CommandHandler,
  CommandOutcome,
  Destination,
  Disposable,
  ForUser,
  HostInfo,
  JsonValue,
  NetRequest,
  NetResponse,
  PermissionName,
  ProviderRegistry,
  Providers,
  RouteRequest,
  ServerHooks,
  SettingValue,
  Side,
  StoredFile,
} from '../api/index'
import { SongstressError } from '../api/common'
import { API_PERMISSIONS, HOST_KEY, type HostBridge, type Needs } from '../host'
import { LIMITS } from '../limits'
import { API_VERSION } from '../version'
import { hmacSha256, sha256 } from './digests'
import { createFiles, type MockUpload } from './files'
import { createLibrary, type MockLibrary, type MockLibraryState, playingTold } from './library'
import { createPlayer, type MockPlayer, type MockPlayerState, type Told } from './player'
import { hostOf, reaches } from './network'
import { adminsOnly, type AdminsOnly } from './admins'
import { createGrants, type Grants, MEMBER_GRANTED, MEMBER_GRANTED_BEFORE_0118 } from './permissions'
import { PERMISSIONS } from '../manifest/schema'
import { HOOK_PERMISSIONS } from '../manifest/rules/permissions'
import { createSent, type MockPost, type MockStartedJob } from './sent'
import { createSurfaces } from './surfaces'
import type { SurfaceState } from '../ui/surface'
import { createWork, MEMBER, pickOf, ranIn, type Declared, type MockJobRun, type MockJobStart, type MockRouteAnswer, type Rendered, type RenderContexts } from './work'
import { paceLists } from './lists'
import { createSaves, createSettings } from './settings'
import { createStores, writeIdOf } from './store'
import { readsAs } from './nothing'
import { comesBefore, holdRange } from './ranges'
import { fillsIn, type Hold, heldProvider, holdFor, holdHook, sourceOf } from './required'
import { mountRegistered, refreshShown, routePush, settledMounts, switchedOff, type Mounted } from './mounted'
import { createSources, mayOpen } from './sources'
import { closeViews } from './views'
import { carriesFor, createCarrier } from './acts'
import { createDevice, type Device } from './offline'
import { goesToServer, keptOnDevice, unanswered, type Answered } from './away'

/** A call the code under test made, by the member's full name ("storage.get"). */
export interface MockCall {
  /** The member's full name, as `storage.get`. */
  readonly member: string
  /** What it was called with, in order. A stored store's write (`useStored`, `createStoredStore`) carries its id
   * after the call's own arguments (API 0.1.18): read `args.slice(0, 2)` for its key and value. */
  readonly args: readonly unknown[]
}

/** A request the code under test made through `net.fetch`. */
export interface MockRequest {
  /** The address asked for. */
  readonly url: string
  /** The method, the headers and the body it was asked with. */
  readonly request: NetRequest
}

/** The parts of a manifest the mock host reads. Hand it your songstress.json
 * as you import it, or a `Manifest` the validator answered. */
export interface MockManifest {
  /** The extension's id. */
  readonly id?: string
  /** The extension's version. */
  readonly version?: string
  /** The extension's name: what the server's words call a source whose
   * declaration gives none (`provider`). */
  readonly name?: string
  /** The versions of the extension API it runs on (API 0.1.18): no mock host
   * is made for a server or, for a client entry, an app out of the range,
   * where Songstress would run none of it (`MockHostOptions.versions`). */
  readonly engines?: { readonly songstress?: string }
  /** The hooks each entry listens to: `emit` throws for a hook not listed. */
  readonly hooks?: { readonly server?: readonly string[]; readonly client?: readonly string[] }
  /** Keyed by the permission's name, as the manifest writes it. */
  readonly permissions?: object
  /** What it adds to Songstress. With it, `render`, `runJob` and `request`
   * refuse an id it does not declare, and `request` a method its route does
   * not take. */
  readonly contributes?: object
}

/** What a mock host is given: the manifest, the settings, the network, answers for other calls, and the side it stands in for. */
export interface MockHostOptions {
  /** The entry under test. Left out, "server". */
  side?: Side
  /** The extension's manifest. With it the mock host refuses what a real one
   * would: a call whose permission the manifest does not ask for, a request
   * to a host its `network` permission does not name (anything goes once it
   * asks for `network.local`: a test cannot tell what is on your network),
   * and a hook it does not list. Left out, nothing is refused. */
  manifest?: MockManifest
  /** The public hosts the admin named when granting, for a manifest whose
   * `network` permission names none (API 0.1.17): a request to any other is
   * refused, as it is until the admin names it. Left out, they named every
   * host the code asks for. */
  hosts?: readonly string[]
  /** What the settings hold, by key. A function answers for one member: it
   * is given the `userId` the code asked for, if any. While one the manifest
   * marks `required` is empty (no value here, no default, or an empty text),
   * nothing of the extension runs for whoever lacks it, as in Songstress (API
   * 0.1.18): `emit`, `run`, `render`, `mount`, `runJob`, `request` and a
   * provider's methods throw, naming it. What fills one in runs all the
   * same: a button of the settings page (`run` of a command placed there, or
   * with `source: 'settings'`), the sign-in, the lifecycle hooks. A value the
   * manifest's setting would not take (an option it no longer has, a number
   * past its bounds) reads as its default, as one an update left behind does. */
  settings?: Record<string, SettingValue | undefined | ((userId: string | undefined) => SettingValue | undefined)>
  /** The network: what answers `net.fetch`. Whatever it leaves out is filled
   * in (status 200, the address asked, no headers, an empty body). With no
   * `fetch`, every request fails. */
  fetch?: (url: string, request: NetRequest) => Awaitable<Partial<NetResponse>>
  /** Answers for any other member, by its full name ("library.getSong"), or
   * in place of the mock host's own ("storage.get"). */
  answers?: Record<string, (...args: never[]) => unknown>
  /** The API versions it plays, for an extension built on a newer SDK than the
   * app or the server it meets: `app` is what `host.info` says (an app before
   * 0.1.16 would end the code for `storage.patch`, `storage.read` or
   * `storage.onChange`: the mock throws so), `server` what the store answers
   * (a server before 0.1.16 answers `storage.patch` and `storage.read`
   * not-available, takes no option on `storage.set` and announces nothing; one
   * before 0.1.18 applies a write sent again with its id once more).
   * With a server before 0.1.18, nothing and a null that was kept read alike:
   * null to the server entry, undefined to an app's `storage.get`,
   * `settings.get` and `commands.execute`. One before it names no `kind` of
   * what a menu was opened on, and such an app hands client code a playlist
   * by its id alone.
   * Left out, both are this SDK's. One that the manifest's
   * `engines.songstress` leaves out runs nothing of the extension, so
   * `createMockHost` throws: the server's always, the app's for a client
   * entry, which a server from API 0.1.18 on hands to no such app. */
  versions?: { app?: string; server?: string }
  /** The library and the members' listening the reads answer from, and the
   * writes and asks change (API 0.1.14): pages, lyrics, plays, top lists,
   * what each plays now, playlists by owner, and each member's own yeses
   * (left out, every member said yes to everything). From API 0.1.18 the
   * server's reads answer from it too, as the server answers them: an item
   * by its id (null when there is none; a read by id finds the player's
   * songs too), an album's and a playlist's songs, a search, and the
   * members (`users`); a list keeps what its `query`, `genre`, `fromYear`,
   * `toYear` and `liked` ask and orders by its `sort`, and refuses an order
   * a list does not have. An `answers` entry still wins. */
  library?: MockLibrary
  /** This device's player and queue, for client code (API 0.1.14): read, and
   * asked as the apps carry an ask out (testdata/data/player-state.json). */
  player?: MockPlayer
  /** The permissions the admin granted, of those the manifest asks for
   * (API 0.1.17). A call that needs one left out is refused, a register that
   * needs one is unheard: it registers nothing and throws nothing, and
   * `console.warn` says so once for each permission (in client code, one of
   * the six a member grants also needs that member's yes), and
   * `host.permissions` answers it `ask-admin`; a member's own yeses are
   * `library.yes`. Left out, the admin granted every permission asked for.
   * `setGranted` changes them as a test goes. */
  granted?: readonly PermissionName[]
  /** The members who are admins of the server, by id (API 0.1.18): they alone
   * run a command the manifest marks `admin`. `run`, `upload` and client
   * code's `commands.execute` refuse it to anyone else (`permission-denied`),
   * its handler told nothing, as Songstress does. Left out, nobody is one,
   * the test's own `member` neither. */
  admins?: readonly string[]
}

type ListenerOf<Hooks, Name> = Name extends keyof Hooks
  ? Hooks[Name] extends (listener: infer Listener) => Disposable
    ? Listener
    : never
  : never

type ArgumentsOf<Listener> = Listener extends (...args: infer Arguments) => unknown ? Arguments : never

/** A hook's name, on either side. */
export type HookName = keyof ServerHooks | keyof ClientHooks

/** What a hook's listeners are called with. */
export type HookArguments<Name extends HookName> = ArgumentsOf<ListenerOf<ServerHooks, Name> | ListenerOf<ClientHooks, Name>>

/** The provider a kind registers: `ProviderOf<'lyrics'>` is a LyricsProvider. */
export type ProviderOf<Kind extends keyof Providers> = Providers[Kind] extends ProviderRegistry<infer Provider> ? Provider : never

/** The mock host, as a test holds it. */
export interface MockHost {
  /** Every call the code made, in order. */
  readonly calls: readonly MockCall[]
  /** Every request it made through `net.fetch`, in order, refused ones too. */
  readonly requests: readonly MockRequest[]
  /** Every run the code queued with `jobs.start`, in order: its job, its
   * input, how long it waits first and who asked. Run one with `runJob`. A
   * start that asks what a run that waits or runs was asked (the same input,
   * for the same member) queues none: it is answered with that run's id, as
   * on the server, and brings it forward when it is to run sooner. */
  readonly started: readonly MockStartedJob[]
  /** Every message the code sent a member's open apps with `ui.post`, in
   * order. The client entry hears one with `emit('onMessage', message)`. */
  readonly posts: readonly MockPost[]
  /** What the code set of its surfaces (badges, context keys, status, overlays), as an app shows it to a
   * member: on the server, every member's under that member's own; in client code, this device's. Each call
   * was held to what the manifest declares and to the rules every app reads a value by.
   * @param userId - The member; left out, the test's own member.
   * @example
   * ```ts
   * import { createMockHost } from 'songstress/testing'
   * import { expect, test } from 'vitest'
   *
   * declare const entry: string // the path of the entry under test
   *
   * test('the inbox counts', async () => {
   *   const host = createMockHost({ manifest: { contributes: { sidebar: [{ id: 'inbox', title: 'Inbox', command: 'sync' }] } } })
   *   await import(entry)
   *   await host.runJob('sync', { userId: 'ana' })
   *   expect(host.surface('ana').badges).toEqual({ inbox: 3 })
   *   host.remove()
   * })
   * ```
   */
  surface(userId?: string): SurfaceState
  /** Fires a hook: each of its listeners is called in turn and waited for.
   * It throws when nothing listens, or when the manifest does not list the
   * hook.
   * @param hook - The hook's name.
   * @param args - What its listeners are called with.
   * @example
   * ```ts
   * import { createMockHost } from 'songstress/testing'
   * import { expect, test } from 'vitest'
   *
   * declare const entry: string // the path of the entry under test
   *
   * test('a play is counted', async () => {
   *   const host = createMockHost({ manifest: { hooks: { server: ['onPlay'] }, permissions: { storage: true } } })
   *   await import(entry)
   *   await host.emit('onPlay', { id: 's1', title: 'So What', artist: 'Miles Davis' }, { userId: 'ana', startedAt: '2026-01-01T20:00:00Z' })
   *   expect(host.calls.map((call) => call.member)).toContain('storage.set')
   *   host.remove()
   * })
   * ```
   */
  emit<Name extends HookName>(hook: Name, ...args: HookArguments<Name>): Promise<void>
  /** Keeps `value` under `key` in the member's part, as a change made
   * elsewhere (the extension's server code, another of the member's apps), and
   * announces it as a host of API 0.1.16 does (`storage.onChange`); resolves
   * once every mounted surface that reads the key has read it and drawn it.
   * `{ missed: true }` keeps it unannounced, as an announcement the app never
   * heard (`reconnect()` then heals it).
   * @param key - The key.
   * @param value - A JSON value; undefined deletes what is kept.
   * @param options - `missed`: keep it without announcing it.
   * @example
   * ```tsx
   * import { createMockHost } from 'songstress/testing'
   * import { expect, test } from 'vitest'
   *
   * declare const entry: string // the path of the client entry under test
   *
   * test('the overlay follows a choice made elsewhere', async () => {
   *   const host = createMockHost({ side: 'client', manifest: { permissions: { storage: {} }, contributes: { overlays: [{ id: 'pet', title: 'Pet' }] } } })
   *   await import(entry)
   *   const overlay = await host.mount('overlay', 'pet')
   *   await host.setStored('prefs', { pet: 'reyna' })
   *   expect(JSON.stringify(overlay.tree)).toContain('reyna')
   *   host.remove()
   * })
   * ```
   */
  setStored(key: string, value: JsonValue | undefined, options?: { missed?: boolean }): Promise<void>
  /** Announces that any key may have changed, as an app does when its live
   * connection comes back; resolves once the mounted surfaces have read again.
   * After `offline()`, the server is back: first it sends what the code
   * changed meanwhile, key by key in the order each first waited and each
   * key's changes in the order made, as an app does (API 0.1.18), telling the
   * code each key once its changes went (`storage.onChange`), so its stores
   * read and confirm; a change the server refuses then is dropped, said in
   * the log, and its key told with no revision; one the server fails for
   * another reason waits for the next `reconnect()`.
   * @example
   * ```tsx
   * import { createMockHost } from 'songstress/testing'
   * import { expect, test } from 'vitest'
   *
   * declare const entry: string // the path of the client entry under test
   *
   * test('a change the app never heard is read when it reconnects', async () => {
   *   const host = createMockHost({ side: 'client', manifest: { permissions: { storage: {} }, contributes: { overlays: [{ id: 'pet', title: 'Pet' }] } } })
   *   await import(entry)
   *   const overlay = await host.mount('overlay', 'pet')
   *   await host.setStored('prefs', { pet: 'reyna' }, { missed: true })
   *   await host.reconnect()
   *   expect(JSON.stringify(overlay.tree)).toContain('reyna')
   *   host.remove()
   * })
   * ```
   */
  reconnect(): Promise<void>
  /** The app can no longer reach the server, as an app of API 0.1.18 plays
   * it, until `reconnect()`: the code's stored state is answered from the
   * app's copy on the device. A read of a key the code read or wrote here
   * answers the copy (`confirmed: false` while changes made here wait; a key
   * never read here fails); a write is kept on the device and answered at
   * once with what then shows, `confirmed: false`; a `set` whose options
   * name a revision (`ifRevision`), or a write with any other options, is
   * refused (`not-available`; a `set`'s `{}` names nothing and is kept), and
   * `storage.keys` fails, as a list cannot say it is unconfirmed. A change
   * made elsewhere meanwhile (`setStored`) is not heard. Every other call
   * the apps send to the server fails as they fail it, `failed`, "the
   * server did not answer": the library's reads, the member's listening,
   * `net.fetch`, `host.permissions`, the extension's files, a command the
   * client entry did not register, a setting not kept on the device. What
   * an app answers on the device answers as ever: the player, the
   * surfaces, `host.info`, a client command, a device's setting, `ui`'s
   * own calls. The code's `onConnectionChange` hears `false`, and `true`
   * again at `reconnect()`, before what waits is sent. Resolves once what
   * that hook set off has shown. In an app's code only (side `client`), of
   * 0.1.18 or later.
   * @example
   * ```tsx
   * import { createMockHost } from 'songstress/testing'
   * import { expect, test } from 'vitest'
   *
   * declare const entry: string // the path of the client entry under test
   *
   * test('a choice made offline shows at once, and is confirmed once it is sent', async () => {
   *   const host = createMockHost({ side: 'client', manifest: { permissions: { storage: {} }, contributes: { overlays: [{ id: 'pet', title: 'Pet' }] } } })
   *   await import(entry)
   *   const overlay = await host.mount('overlay', 'pet')
   *   await host.offline()
   *   await overlay.press('Choose Reyna')
   *   expect(JSON.stringify(overlay.tree)).toContain('(saved on this device)')
   *   await host.reconnect()
   *   expect(JSON.stringify(overlay.tree)).not.toContain('saved on this device')
   *   host.remove()
   * })
   * ```
   */
  offline(): Promise<void>
  /** Saves a setting as a person does in Settings: the server's (an admin's),
   * or a member's own with `{ userId }`. `settings.get` answers it from then
   * on (cleared, the manifest's default); a member's own, set here or
   * answered for them by a function given in `settings`, stays theirs over
   * the server's. Every `settings.onChange` listener hears it as Songstress
   * tells it, what `settings.get` answers then (cleared, its default, else
   * no value), and a mounted target that reads it (`useSetting`) has drawn
   * it when this resolves. In an app's code (side `client`), each save as
   * `{ key, value }`; a secret is told to no app's code, nor another
   * member's setting. In a server entry (API 0.1.17), a save that changed
   * what `settings.get` answers, a secret's value too, a member's own as
   * `{ key, value, userId }`; a save that changed nothing tells nothing.
   * @param key - The setting's key.
   * @param value - Its new value; undefined clears it.
   * @param whose - `userId`: the member whose own setting it is.
   * @example
   * ```tsx
   * import { createMockHost } from 'songstress/testing'
   * import { expect, test } from 'vitest'
   *
   * declare const entry: string // the path of the client entry under test
   *
   * test('the panel follows the greeting', async () => {
   *   const host = createMockHost({ side: 'client', settings: { greeting: 'Hello' }, manifest: { contributes: { panels: [{ id: 'hello', title: 'Hello' }] } } })
   *   await import(entry)
   *   const panel = await host.mount('panel', 'hello')
   *   await host.setSetting('greeting', 'Kumusta')
   *   expect(JSON.stringify(panel.tree)).toContain('Kumusta')
   *   host.remove()
   * })
   * ```
   */
  setSetting(key: string, value: SettingValue | undefined, whose?: { userId?: string }): Promise<void>
  /** Sets what the admin granted, or with `userId` what that member said
   * yes to, as they change it in Songstress (API 0.1.17); `host.permissions`
   * answers from it at once. A change Songstress starts the entry again for
   * ends every registration the code made, as that start does: the admin's
   * grants on either side, and in client code the member signed in's own
   * yeses (`userId` 'member'). Import the entry again (after
   * `vi.resetModules()`) to start it with what it may call now: a register
   * refused before then lands. A member's yes on the server starts nothing:
   * it changes whom a hook is told of.
   * @param permissions - Every permission granted now; one left out is not.
   * @param whose - `userId`: the member whose own yeses these are.
   * @example
   * ```ts
   * import { createMockHost } from 'songstress/testing'
   * import { expect, test, vi } from 'vitest'
   *
   * declare const entry: string // the path of the entry under test
   *
   * test('the sync job comes once the admin grants jobs', async () => {
   *   const manifest = { permissions: { jobs: {} }, contributes: { jobs: [{ id: 'sync', title: 'Sync' }] } }
   *   const host = createMockHost({ manifest, granted: [] })
   *   await import(entry) // jobs.register registers nothing, and the rest runs
   *   await expect(host.runJob('sync')).rejects.toThrow(/Nothing is registered/)
   *   host.setGranted(['jobs'])
   *   vi.resetModules()
   *   await import(entry)
   *   expect((await host.runJob('sync')).runId).toBe('run-1')
   *   host.remove()
   * })
   * ```
   */
  setGranted(permissions: readonly PermissionName[], whose?: { userId?: string }): void
  /** The admin switches the extension off, as in Songstress (API 0.1.18).
   * On the server, its `onDisable` listeners are told first, with the
   * version, as the server tells them before the code stops (when
   * songstress.json lists the hook; the server waits ten seconds at most,
   * the mock for the listener, and what it throws rejects `disable`, the
   * code stopped all the same). Then the code stops: every registration it
   * made ends, on either side, and every target the test holds of it
   * (`host.mount`) shows nothing, as an app takes down what it contributed
   * (a page's own "This page isn't here", no status item, no overlay):
   * `drawn` null, `error` saying why, each `until` refused. A run of a job
   * still waiting ends, as the server skips it (the next `jobs.start` queues
   * a new one), and every in-app view the test holds (`openView`) closes, as
   * an app takes it down, taking no more input. The code is told nothing
   * more; a job run already running is not cut short (on a server it is,
   * and then skipped). Import the entry again (after `vi.resetModules()`)
   * to switch it on again, as Songstress starts it, and `emit('onEnable')`
   * as the server tells it then.
   * @example
   * ```ts
   * import { createMockHost } from 'songstress/testing'
   * import { expect, test } from 'vitest'
   *
   * declare const entry: string // the path of the server entry under test
   *
   * test('switched off, it keeps that it was paused, and its command goes', async () => {
   *   const host = createMockHost({ manifest: { hooks: { server: ['onDisable'] }, permissions: { storage: {} } } })
   *   await import(entry) // registers onDisable and the command `sync`
   *   await host.disable()
   *   expect(host.calls.some((call) => call.member === 'storage.set')).toBe(true)
   *   await expect(host.run('sync')).rejects.toThrow(/Nothing is registered/)
   *   host.remove()
   * })
   * ```
   */
  disable(): Promise<void>
  /** Runs a command the code registered, as a person picking it would: a
   * press, unless `source` is `code` (client code ran it, which is none).
   * `context` is laid over `{ userId: 'member', source: 'menu', client }`,
   * `client` the app a mounted target that handed the command back is held
   * in, else the web (none when `source` is `code`). A command the manifest
   * places on the settings page alone is run from there (`source: 'settings'`).
   * With the menu it was picked from (`location`), the input is handed over
   * as that menu hands it: the song, album, artist or playlist whole to an
   * extension that may read it, its id alone to any other, and the context's
   * `kind` says which it is (for a search result's menu, give the `kind`).
   * @param command - The command's id.
   * @param input - What its handler is given as its input: null when left out.
   * @param context - Laid over `{ userId: 'member', source: 'menu', client }`.
   * @example
   * ```ts
   * import { createMockHost } from 'songstress/testing'
   * import { expect, test } from 'vitest'
   *
   * declare const entry: string // the path of the entry under test
   *
   * test('the command answers the plays', async () => {
   *   const host = createMockHost()
   *   await import(entry)
   *   const outcome = await host.run('song-plays', { songId: 's1' }, { userId: 'ana' })
   *   expect(outcome?.value).toBe(0)
   *   host.remove()
   * })
   * ```
   */
  run(command: string, input?: unknown, context?: Partial<CommandContext>): Promise<CommandOutcome | undefined>
  /** The provider the code registered under a kind and an id. Without a
   * manifest it is that object itself. With one, each method is asked as the
   * server asks it (API 0.1.18; SPEC.md section 11), and refused, never
   * called, where the server refuses it, in its words: a source
   * `contributes.providers` does not declare (`no-source`, "Tunes has no
   * source "x"."), a method its declaration does not offer (`not-offered`,
   * "Tunes does not offer lookup.album."), a play provider the admin turned
   * off (`setPlay`), a scrobble for a member who said no to `listening.read`
   * (`library.yes`). It is told the context last, `{}` when the test gives
   * none, and a similarArtists limit held to 1 to 50, its answer cut to it.
   * What it answers or throws comes back as it is, a throw as thrown; the
   * server answers a throw with `provider-failed` and the ProviderFailure's
   * code, or `broken` for anything else, which the mock does not model, nor
   * the deadlines or the server's reading of an answer.
   * @param kind - The provider kind.
   * @param id - The id it was registered under.
   * @example
   * ```ts
   * import { createMockHost } from 'songstress/testing'
   * import { expect, test } from 'vitest'
   *
   * declare const entry: string // the path of the entry under test
   *
   * test('the search finds the song', async () => {
   *   const host = createMockHost({ fetch: () => ({ status: 200, body: '[{"id":"1","title":"Halo","artists":["Beyonce"]}]' }) })
   *   await import(entry)
   *   const results = await host.provider('search', 'my-source').search({ text: 'halo', types: ['track'], limit: 5, offset: 0 }, {})
   *   expect(results.tracks?.[0]?.title).toBe('Halo')
   *   host.remove()
   * })
   * ```
   */
  provider<Kind extends keyof Providers>(kind: Kind, id: string): ProviderOf<Kind>
  /** The admin turns a source's play provider on or off, as in Songstress
   * (API 0.1.18). On until turned off, as the mock grants what is asked;
   * off, with a manifest, `provider('play', id)` is refused as the server
   * refuses it ("Playing from Tunes is switched off."), and a source the
   * manifest declares no play provider for is refused, on or off. With no
   * manifest nothing is refused, so play is never off.
   * @param source - The source's id.
   * @param on - On, or off.
   * @example
   * ```ts
   * import { createMockHost, type MockManifest } from 'songstress/testing'
   * import { expect, test } from 'vitest'
   *
   * declare const manifest: MockManifest // declares contributes.providers.play: [{ id: 'tunes' }]
   * declare const entry: string // the path of the server entry under test
   *
   * test('plays nothing once the admin turns it off', async () => {
   *   const host = createMockHost({ manifest })
   *   await import(entry)
   *   const track = { id: '1', title: 'So What', artists: ['Miles Davis'] }
   *   expect(await host.provider('play', 'tunes').resolve(track, {})).not.toBeNull()
   *   host.setPlay('tunes', false)
   *   await expect(host.provider('play', 'tunes').resolve(track, {})).rejects.toThrow(/switched off/)
   *   host.remove()
   * })
   * ```
   */
  setPlay(source: string, on: boolean): void
  /** What the code handed to any registering member, by the member's full
   * name and, where it takes one, the id: `registered('jobs.register', 'sync')`
   * is that job's handler, `registered('signIn.register')` the sign-in's.
   * @param member - The registering member's full name, as `jobs.register`.
   * @param id - The id it was registered under, where it takes one.
   * @example
   * ```ts
   * import type { JobHandler } from 'songstress/server'
   * import { createMockHost } from 'songstress/testing'
   * import { expect, test } from 'vitest'
   *
   * declare const entry: string // the path of the entry under test
   *
   * test('the job reports its progress', async () => {
   *   const host = createMockHost()
   *   await import(entry)
   *   const steps: number[] = []
   *   await host.registered<JobHandler>('jobs.register', 'mark-live')({ runId: 'r1', progress: (done) => steps.push(done), again: () => {} })
   *   expect(steps.length).toBeGreaterThan(0)
   *   host.remove()
   * })
   * ```
   */
  registered<Handler = unknown>(member: string, id?: string): Handler
  /** Renders a page, a panel or a status item the code registered, as an
   * app asks for it, and reads the answer as every app reads it
   * (`songstress/ui`): what Songstress would draw. A page is `ok` with its
   * tree, or refused as `too-large` (over `UI_CAPS`) or `unreadable`; a node
   * no app knows is kept as `{ type: 'unknown' }`. `context` is laid over the
   * member `member` on the web, with no params.
   * @param kind - `page`, `panel` or `status`.
   * @param id - The id it was registered under.
   * @param context - Laid over what its renderer is told by default.
   * @example
   * ```ts
   * import { createMockHost } from 'songstress/testing'
   * import { expect, test } from 'vitest'
   *
   * declare const entry: string // the path of the entry under test
   *
   * test('the page lists the plays, as every app draws it', async () => {
   *   const host = createMockHost()
   *   await import(entry)
   *   const read = await host.render('page', 'recent', { userId: 'ana' })
   *   expect(read.ok && read.tree.type).toBe('list')
   *   host.remove()
   * })
   * ```
   */
  render<Kind extends keyof Rendered>(kind: Kind, id: string, context?: Partial<RenderContexts[Kind]>): Promise<Rendered[Kind]>
  /** Mounts a page, a panel or a status item the code registered, as an app
   * that shows it does: it keeps its state, renders again when it changes,
   * and a test presses, changes and submits what it holds (`Mounted`). A
   * server's target (the mock host stands in for the server, or the manifest
   * says `render: "server"`) is rendered in one pass each time. `context` is
   * laid over the member `member` on the web, with no params.
   * @param kind - `page`, `panel` or `status`.
   * @param id - The id it was registered under.
   * @param context - Laid over what its renderer is told by default.
   * @example
   * ```ts
   * import { createMockHost } from 'songstress/testing'
   * import { expect, test } from 'vitest'
   *
   * declare const entry: string // the path of the client entry under test
   *
   * test('the counter counts', async () => {
   *   const host = createMockHost({ side: 'client' })
   *   await import(entry)
   *   const page = await host.mount('page', 'counter')
   *   await page.press('Add')
   *   expect(page.tree).toMatchSnapshot()
   *   await page.unmount()
   *   host.remove()
   * })
   * ```
   */
  mount<Kind extends keyof Rendered>(kind: Kind, id: string, context?: Partial<RenderContexts[Kind]>): Promise<Mounted<Kind>>
  /** Runs a job the code registered, once, as Songstress runs it. The first
   * run `jobs.start` queued that still waits is the one that runs, with its
   * id, its input and its member; `start` names which, by its input, its
   * member or both. When none waits that is what `start` names, it is a run
   * of its own, with what `start` says: with nothing said, one of the job's
   * own schedule. Resolves to the run, with each progress it reported;
   * rejects with what the handler threw, as a failed run.
   * @param id - The job's id.
   * @param start - The run's input, and the member it is for.
   * @example
   * ```ts
   * import { createMockHost } from 'songstress/testing'
   * import { expect, test } from 'vitest'
   *
   * declare const entry: string // the path of the entry under test
   *
   * test('the job reports how far it is', async () => {
   *   const host = createMockHost()
   *   await import(entry)
   *   const run = await host.runJob('mark-live', { input: { since: '2026-01-01' } })
   *   expect(run.progress.at(-1)).toMatchObject({ done: 10, total: 10 })
   *   host.remove()
   * })
   * ```
   */
  runJob(id: string, start?: MockJobStart): Promise<MockJobRun>
  /** Calls a route the code registered, as a signed-in member's request
   * reaches it: laid over a request from `member` with the route's declared
   * method (GET when no manifest is given), no params, no query and no body.
   * Resolves to what Songstress sends on: the status (200 when left out) and
   * the body as JSON. A status Songstress would not pass on (a redirect,
   * say) rejects.
   * @param route - The route's id.
   * @param request - Laid over the request its handler is given.
   * @example
   * ```ts
   * import { createMockHost } from 'songstress/testing'
   * import { expect, test } from 'vitest'
   *
   * declare const entry: string // the path of the entry under test
   *
   * test('the route answers a member their plays', async () => {
   *   const host = createMockHost()
   *   await import(entry)
   *   const answer = await host.request('plays', { query: { song: 's1' }, userId: 'ana' })
   *   expect(answer).toEqual({ status: 200, body: { plays: 0 } })
   *   host.remove()
   * })
   * ```
   */
  request(route: string, request?: Partial<RouteRequest>): Promise<MockRouteAnswer>
  /** Takes the mock host away. Later calls throw "no host" again.
   * @example
   * ```ts
   * import { createMockHost, type MockHost } from 'songstress/testing'
   * import { afterEach, beforeEach } from 'vitest'
   *
   * let host: MockHost
   *
   * beforeEach(() => {
   *   host = createMockHost()
   * })
   *
   * // Each test starts with no host: calls made after this throw "no-host".
   * afterEach(() => host.remove())
   * ```
   */
  remove(): void
  /** What the code did in members' names: favourites, ratings, playlists,
   * songs asked for (API 0.1.14). */
  readonly library: MockLibraryState
  /** This device's player and queue as they are now (API 0.1.14). Each
   * change, the code's own ask or a pressed `play` or `queue` action, tells
   * the code the hooks an app tells then, in the app's order (API 0.1.17). */
  readonly player: MockPlayerState
  /** Every page opened, in order: by `ui.navigate`, or by a `navigate` action a mounted target's press gave back
   * (API 0.1.17). */
  readonly navigated: readonly Destination[]
  /** A person pressed something of the extension's now: for five seconds it
   * covers one `player.playSongs` or `ui.navigate` and ten other asks that
   * need a press (the queue's edits; in a Jam, every ask), then it is spent.
   * `run` counts as one, as a command a person ran does.
   * @example
   * ```ts
   * import { createMockHost } from 'songstress/testing'
   * import { expect, test } from 'vitest'
   *
   * declare const entry: string // the path of the client entry under test
   *
   * test('the mix plays at once when pressed for', async () => {
   *   const host = createMockHost({ side: 'client', player: { queue: [{ id: 's1', title: 'A', artist: 'B' }], playing: true, library: [{ id: 's2', title: 'C', artist: 'D' }] } })
   *   await import(entry)
   *   host.press()
   *   await host.run('play-mix')
   *   expect(host.player.song).toBe('s2')
   *   host.remove()
   * })
   * ```
   */
  press(): void
  /** The extension's files of a part, as the code kept them: the test's own
   * member's (left out), another member's, or `''` for the extension's own.
   * @param userId - The member; `''` for the extension's own part.
   * @example
   * ```ts
   * import { createMockHost } from 'songstress/testing'
   * import { expect, test } from 'vitest'
   *
   * declare const entry: string // the path of the entry under test
   *
   * test('a backup is kept for the member', async () => {
   *   const host = createMockHost()
   *   await import(entry)
   *   await host.runJob('backup', { userId: 'ana' })
   *   expect(host.files('ana').map((file) => file.name)).toEqual(['backup.json'])
   *   host.remove()
   * })
   * ```
   */
  files(userId?: string): StoredFile[]
  /** An upload action carried out as an app does: the files a person picked
   * kept in their part (under `folder`, their own names cleaned, each held to
   * what its name says), then `command` run with `source: 'upload'`, the
   * names in `answer` and what was kept in `files`.
   * @param command - The upload action's command.
   * @param files - What the person picked: each file's own name and its bytes or text.
   * @param options - The action's `folder` and `input`, and the member who picked (the test's own when left out).
   * @example
   * ```ts
   * import { createMockHost } from 'songstress/testing'
   * import { expect, test } from 'vitest'
   *
   * declare const entry: string // the path of the entry under test
   *
   * test('a pet is added from its two files', async () => {
   *   const host = createMockHost()
   *   await import(entry)
   *   await host.upload('add-pet', [{ name: 'pet.json', data: '{"id":"prince"}' }, { name: 'Prince.webp', data: new Uint8Array([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50]) }], { folder: 'pets' })
   *   expect(host.files().map((file) => file.name)).toEqual(['pets/pet.json', 'pets/prince.webp'])
   *   host.remove()
   * })
   * ```
   */
  upload(command: string, files: readonly MockUpload[], options?: { folder?: string; input?: unknown; userId?: string }): Promise<CommandOutcome | undefined>
  /** The person closes the question shown now unanswered, as they close
   * Songstress's picker, its field or its file picker, or say no to a
   * confirm (API 0.1.18): the question a press of a mounted target or the
   * last command the test ran answered (a `pick`, an `input`, an `upload`, or
   * a `confirm` whose yes runs a command: one whose yes runs none, the mock
   * answers yes as it hands it back), until the test answers it by running
   * its command. Nothing
   * more runs, and what the person was doing is done: a target the server
   * entry renders is rendered again once, as an app draws it at the end of
   * any chain, if a command of it ran (a press's own question closed draws
   * nothing). One question is shown at a time: one asked while another is
   * shown puts that one away unanswered, as the apps do. Throws when none is
   * shown.
   * @example
   * ```ts
   * import { createMockHost } from 'songstress/testing'
   * import { expect, test } from 'vitest'
   *
   * declare const entry: string // the path of the entry under test
   *
   * test('closing the picker leaves the count, and the page shows it', async () => {
   *   const host = createMockHost()
   *   await import(entry)
   *   const page = await host.mount('page', 'count')
   *   const pressed = await page.press('Add some')
   *   if (pressed?.type === 'invoke') await host.run(pressed.command) // answers a pick
   *   await host.dismiss()
   *   expect(JSON.stringify(page.drawn)).toContain('Added 0')
   *   host.remove()
   * })
   * ```
   */
  dismiss(): Promise<void>
}

/** An answer of the table; called with whatever the code passed. */
type Answer = (...args: never[]) => unknown

const ask = (answer: Answer, args: readonly unknown[]) => (answer as (...given: readonly unknown[]) => unknown)(...args)

interface Registration {
  readonly id?: string
  readonly handler: unknown
  /** Whether it took another's place, which the log says. */
  readonly again: boolean
}

/** A member that hands code over instead of asking for something. */
const registers = (member: string) => member.startsWith('hooks.') || member.endsWith('.register') || LISTENERS_OF.has(member)

/** The members that hand over a listener of a change. */
const LISTENERS_OF: ReadonlySet<string> = new Set(['settings.onChange', 'storage.onChange'])

/** The id a register is held under: the one it names, or the one sign-in's own. A listener has none. */
function idOf(member: string, args: readonly unknown[]): string | undefined {
  if (args.length > 1) return String(args[0])
  return member === 'signIn.register' ? 'sign-in' : undefined
}

/** What an entry registered, by member. The newest handler of an id answers, on every host, and `say` is told once that
 * it took another's place (testdata/data/registered-twice.json). `older`: the side of a host before API 0.1.18, where a
 * server refused the second and an app said nothing of it. */
function createRegistry(older: Side | null, say: (text: string) => void) {
  const kept = new Map<string, Registration[]>()
  /** The registers taken unheard, by member: what each lacked. */
  const refused = new Map<string, Lack>()
  /** The permissions an unheard register was said for since the entry started: once each. */
  const said = new Set<string>()
  const all = (member: string): Registration[] => {
    const list = kept.get(member) ?? []
    kept.set(member, list)
    return list
  }
  return {
    all,
    /** Everything it holds, handlers and listeners together. */
    count: (): number => [...kept.values()].reduce((sum, list) => sum + list.length, 0),
    /** A register refused for a permission asked for and not granted (in an app, a hook's not asked for too) is
     * unheard: it registers nothing (SPEC.md, section 8). Whether it is the first for its permission since the entry
     * started: that one is said. */
    unheard(member: string, lack: Lack): boolean {
      refused.set(member, lack)
      if (said.has(lack.permission)) return false
      said.add(lack.permission)
      return true
    },
    /** What a register of `member` lacked, if one was taken unheard. */
    lacked: (member: string): Lack | undefined => refused.get(member),
    /** Ends every registration, as the entry's start again ends them. */
    clear() {
      kept.clear()
      refused.clear()
      said.clear()
    },
    add(member: string, args: readonly unknown[]): Disposable {
      const id = idOf(member, args)
      const list = all(member)
      const held = id === undefined ? undefined : list.find((one) => one.id === id)
      if (held) {
        if (older === 'server') throw new SongstressError('invalid', `"${id}" is registered already: dispose of it first`)
        list.splice(list.indexOf(held), 1)
        if (older === null && !held.again) say(`${member} takes "${id}" again: the newer handler answers from now on`)
      }
      const entry: Registration = { id, handler: args.at(-1), again: held !== undefined }
      list.push(entry)
      return {
        dispose() {
          const at = list.indexOf(entry)
          if (at >= 0) list.splice(at, 1)
        },
      }
    },
    /** The last one registered under the id. */
    one(member: string, id?: string): unknown {
      const found = all(member).findLast((entry) => id === undefined || entry.id === id)
      if (found) return found.handler
      throw new Error(`Nothing is registered with songstress.${member}${id === undefined ? '' : ` under "${id}"`}.`)
    },
  }
}

/** What an unheard register hands back: a Disposable of nothing. */
const UNHEARD: Disposable = Object.freeze({ dispose() {} })

/** The extension's id, as `host.info` answers it: the manifest's, or the mock's own. */
const extensionIdOf = (options: MockHostOptions): string => options.manifest?.id ?? 'mock.extension'

/** The test's console, read when it says something (so a test's spy on `console.warn` hears it): the SDK's own
 * types know no console, as code in the sandbox has none of its own. */
const warn = (text: string): void => (globalThis as { console?: { warn(text: string): void } }).console?.warn(text)

/** Why a register refused here registers nothing: the permission it needs, and whether the manifest asks for it. */
interface Lack {
  readonly permission: string
  readonly asked: boolean
}

/** What every host says of a register whose permission the manifest does not ask for: the server and an app's
 * register that is not a hook throw it, an app's hook says it once (refused-registers.json). */
const notAskedFor = (member: string, permission: string): string =>
  `${member} needs the ${permission} permission, which songstress.json does not ask for: add "${permission}" to its permissions`

/** What every host says of an unheard register, once for its permission (testdata/data/refused-registers.json). */
const unheardLine = (member: string, { permission, asked }: Lack): string =>
  `unheard: ${asked ? `${member} needs the ${permission} permission, which is not granted: registers that need it register nothing until it is` : notAskedFor(member, permission)}`

/** What the manifest and the admin let through. With no manifest, everything of the side's API. */
function createRules(side: Side, manifest: MockManifest | undefined, held: Grants, named: readonly string[] | undefined) {
  const table: Readonly<Record<string, Needs>> = API_PERMISSIONS[side]
  const asked: { readonly [name: string]: unknown } = { ...manifest?.permissions }
  /** Whether the admin granted `permission`: every one, unless the test said which. */
  const grants = held.grants
  /** The permission a member of this side needs; null for none, or a request's (judged by its address, in
   * reach()). Refused when the side lacks the member. */
  const needsOf = (member: string): string | null => {
    const needs = table[member]
    if (needs === undefined) throw new SongstressError('not-available', `${member} is not in the ${side} entry's API.`)
    return needs === null || needs === 'network' ? null : needs
  }
  /** Whether the manifest asks for `permission`; with no manifest, everything is asked for. */
  const asks = (permission: string): boolean => manifest === undefined || permission in asked
  const notGranted = (what: string, needs: string) =>
    new SongstressError('permission-denied', `${what} needs the permission "${needs}", which the admin has not granted.`)
  return {
    asks,
    /** The permissions the manifest asks for; every one with no manifest. */
    asked: (): readonly string[] => (manifest === undefined ? PERMISSIONS : Object.keys(asked)),
    grants,
    /** Where each permission stands, for a member or for none (host.permissions). */
    states: held.states,
    /** Refuses a member this side lacks, one whose permission the manifest does not ask for, or one the admin did
     * not grant; in an app, also one that needs a yes the member signed in has not said. */
    allow(member: string): void {
      const needs = needsOf(member)
      if (needs === null) return
      if (!asks(needs)) throw new SongstressError('permission-denied', `${member} needs the permission "${needs}", which the manifest does not ask for.`)
      if (!grants(needs)) throw notGranted(member, needs)
      if (side === 'client' && !held.holds(needs, MEMBER)) {
        throw new SongstressError('permission-denied', `${member} needs the permission "${needs}", which the member has not said yes to.`)
      }
    },
    /** What a register lacks here (SPEC.md, section 8): its permission asked for and not granted (the admin's
     * grant, and in an app the member's yes to one of the six they grant), so it registers nothing; null when it
     * goes through. One this side lacks is refused at once. So is one whose permission the manifest does not ask
     * for, as it can never work, except an app's hook: unheard, as the apps always took it, since an installed
     * extension with such a dead hook loads in every app released so far and an app update must never be what
     * stops it. No app register that is not a hook needs a permission yet, so its throw breaks nobody. */
    lacks(member: string): Lack | null {
      const needs = needsOf(member)
      if (needs === null) return null
      if (!asks(needs)) {
        if (side === 'server' || !member.startsWith('hooks.')) throw new SongstressError('permission-denied', notAskedFor(member, needs))
        return { permission: needs, asked: false }
      }
      const holds = side === 'client' ? held.holds(needs, MEMBER) : grants(needs)
      return holds ? null : { permission: needs, asked: true }
    },
    /** Refuses a request to a host the manifest's `network` permission does not name (or the admin, when it names
     * none), or that the admin's grants do not reach. */
    reach(url: string): void {
      if (!grants('network') && !grants('network.local')) throw notGranted(`A request to ${hostOf(url) || url}`, 'network')
      if (manifest === undefined || 'network.local' in asked) return
      const own = (asked.network as { hosts?: readonly string[] } | undefined)?.hosts
      const hosts = own ?? ('network' in asked ? named : [])
      if (hosts === undefined || reaches(hosts, url)) return
      const where = hostOf(url) || url
      const who = own || !('network' in asked) ? 'the manifest\'s "network" permission does not name' : 'the admin did not name'
      throw new SongstressError('permission-denied', `A request to ${where} is refused: ${who} that host.`)
    },
    /** Whether the manifest lists a hook for a side; every hook when no manifest was given. */
    lists: (where: 'server' | 'client', hook: string): boolean => manifest === undefined || manifest.hooks?.[where]?.includes(hook) === true,
    /** Refuses a hook the manifest does not list, or whose permission the admin did not grant: Songstress would
     * not tell the entry of it; nor while a required setting is empty (`hold`) for whom `args` tell of. */
    hears(hook: string, hold: Hold, args: readonly unknown[]): void {
      const needs = (HOOK_PERMISSIONS[side] as Readonly<Record<string, string | null>>)[hook]
      if (needs && !grants(needs)) throw new Error(`${hook} needs the permission "${needs}", which the admin has not granted, so Songstress would never tell it.`)
      if (manifest !== undefined && !manifest.hooks?.[side]?.includes(hook)) {
        throw new Error(`The manifest does not list ${hook} under hooks.${side}, so Songstress would never start the entry for it.`)
      }
      holdHook(hold, hook, needs === 'listening.read', args)
    },
    /** What the manifest declares under `contributes[kind]` by `id`; a refusal when it declares none. */
    declared: ((kind, id) => {
      if (manifest?.contributes === undefined) return undefined
      const list = (manifest.contributes as Readonly<Record<string, unknown>>)[kind]
      const found = (Array.isArray(list) ? (list as { id?: unknown; method?: string }[]) : []).find((item) => item.id === id)
      if (found) return found
      throw new Error(`The manifest declares no ${kind} "${id}" under contributes.${kind}, so Songstress would never call it.`)
    }) satisfies Declared,
  }
}

interface Parts {
  readonly store: ReturnType<typeof createStores>
  /** Tells every listener of storage.onChange a change, as the server announces one to the member's apps. */
  readonly told: (change: { key?: string; revision?: number }) => void
  readonly options: MockHostOptions
  readonly adminsAlone: AdminsOnly
  readonly side: Side
  readonly requests: MockRequest[]
  readonly registry: ReturnType<typeof createRegistry>
  readonly rules: ReturnType<typeof createRules>
  readonly settings: ReturnType<typeof createSettings>
}

/** The members the mock host answers itself. */
function ownAnswers({ store, told, options, side, requests, registry, rules, settings, adminsAlone }: Parts): Record<string, Answer> {
  const info = (): HostInfo => ({
    apiVersion: options.versions?.app ?? API_VERSION,
    side,
    extension: { id: extensionIdOf(options), version: options.manifest?.version ?? '0.0.0' },
  })
  const setting = (key: string, user?: ForUser) => settings.answers(side, key, user?.userId)
  const fetch = async (url: string, request: NetRequest = {}): Promise<NetResponse> => {
    requests.push({ url, request })
    rules.reach(url)
    if (!options.fetch) throw new SongstressError('failed', `The mock host has no network: give createMockHost a "fetch" to answer ${url}.`)
    return { status: 200, url, headers: {}, body: '', ...(await options.fetch(url, request)) }
  }
  // Where each permission asked stands (API 0.1.17): in an app, for the member signed in; on the server, for the
  // member named, or the admin's grants alone.
  const permissions = (user?: ForUser) => {
    if (side === 'client' && user !== undefined) throw new SongstressError('invalid', 'client code is the signed-in member\'s own: it names no member')
    return rules.states(rules.asked(), side === 'client' ? MEMBER : user?.userId)
  }
  const execute = async (id: string, input?: unknown) => {
    adminsAlone(id, MEMBER)
    const handler = registry.one('commands.register', id) as CommandHandler
    return (await handler(input ?? null, { userId: MEMBER, source: 'code' }))?.value
  }
  // A write's id, its fourth argument, as a server of 0.1.18 reads it: an older one reads none there.
  const ids = (raw: unknown) => (before0118(options.versions?.server) ? undefined : writeIdOf(raw))
  return {
    'storage.get': store.get,
    // In an app a write is answered with the server's order of it (API 0.1.16).
    'storage.read': store.read,
    // A patch is merged into what is kept and answered with the merged value (RFC 7396, API 0.1.16); one sent again
    // with the id of a write applied before, with the key as it is now (API 0.1.18).
    'storage.patch': (key: string, patch: JsonValue, user?: ForUser, id?: unknown) => {
      const before = store.again(key, user, ids(id))
      if (before) return before
      const kept = store.patch(key, patch, user)
      store.noteSent(key, user, ids(id))
      if (side === 'client') told({ key, revision: kept.revision })
      return kept
    },
    // A write is answered with what it came to, and in an app every app of the member hears it (API 0.1.16).
    'storage.set': (key: string, value: unknown, user?: ForUser & { ifRevision?: number }, id?: unknown) => {
      const before = store.again(key, user, ids(id))
      if (before) return before
      const kept = store.set(key, value, user)
      if (kept.written) store.noteSent(key, user, ids(id))
      if (side === 'client' && kept.written) told({ key, revision: kept.revision })
      return kept
    },
    'storage.delete': (key: string, user?: ForUser, _unused?: unknown, id?: unknown) => {
      const before = store.again(key, user, ids(id))
      if (before) return before
      const revision = store.delete(key, user)
      store.noteSent(key, user, ids(id))
      if (side === 'client') told({ key, revision })
      // Said only of one sent with an id, a stored store's: the code's own delete resolves to nothing.
      return ids(id) ? { written: true, revision } : undefined
    },
    'storage.keys': store.keys,
    'secrets.get': store.secrets.get,
    'secrets.set': store.secrets.set,
    'secrets.delete': store.secrets.delete,
    'settings.get': setting,
    'net.fetch': fetch,
    // A request's digests, as the server's host works them out (testdata/digests.json).
    'net.sha256': sha256,
    'net.hmacSha256': hmacSha256,
    'host.info': info,
    'host.permissions': permissions,
    'commands.execute': execute,
    // A notice reaches no app here: it is in `calls`, for a test to look at.
    // `ui.refresh` renders what the test holds (createMockHost).
    'ui.notify': () => undefined,
  }
}

/** The listeners of one hook; the calls that may wait for their answers. */
const LISTENERS = 64
const WAITING = 1024

/** The members a host before API 0.1.16 lacks, and whether a version is one before 0.1.`patch` (left out: this SDK's,
 * none). */
const SINCE_STORES: ReadonlySet<string> = new Set(['storage.patch', 'storage.read', 'storage.onChange'])
const before0116 = (version: string | undefined): boolean => comesBefore(version, '0.1.16')
const before0118 = (version: string | undefined): boolean => comesBefore(version, '0.1.18')

/** How an older app or server refuses what it lacks (MockHostOptions.versions): an older app ends the code for a
 * call it does not know (here, an error that says so), an older server answers it not-available and takes no option
 * on storage.set. */
function olderThanStores(versions: MockHostOptions['versions']): (member: string, args: readonly unknown[]) => Error | null {
  return (member, args) => {
    if (before0116(versions?.app) && SINCE_STORES.has(member)) return new Error(`The app would stop the code: an app of API ${versions?.app} knows no ${member}.`)
    if (!before0116(versions?.server)) return null
    if (member === 'storage.patch' || member === 'storage.read') return new SongstressError('not-available', `${member} is not something the server answers for client code`)
    if (member === 'storage.set' && args[2] !== undefined && args[2] !== null) return new SongstressError('invalid', 'client code names no member')
    return null
  }
}

/** The bridge the SDK calls: registrations answer at once, as on a real host; everything else with a promise. In an
 * app of 0.1.18 or later, the app's copy of the stored state on the device (offline.ts) answers the stored state's
 * calls, passing them to the server's answers while it reaches the server and nothing of their key waits. */
function createBridge(parts: Parts, calls: MockCall[], more: Readonly<Record<string, Answer>>): { bridge: HostBridge; device: Device | null } {
  const { options, registry, rules, side } = parts
  const answers: Record<string, Answer> = { ...ownAnswers(parts), ...more, ...options.answers }
  // A test that answers storage.get itself is answered so by storage.read too (API 0.1.16), at no revision.
  const readAs = options.answers?.['storage.get']
  if (readAs && !options.answers?.['storage.read']) answers['storage.read'] = async (...args: unknown[]) => ({ value: await ask(readAs, args), revision: 0 })
  if (side === 'client') paceLists(answers)
  // In an app, what a session holds past its caps ends it (the apps' end('message')): the kit throws, saying so.
  let waiting = 0
  const listened = (member: string) => {
    const listener = member.startsWith('hooks.') || LISTENERS_OF.has(member)
    if (side === 'client' && listener && registry.all(member).length >= LISTENERS) {
      throw new Error(`The app would stop the code: ${member} takes ${LISTENERS} listeners.`)
    }
    if (side === 'server' && registry.count() >= LIMITS.registrations) {
      throw new SongstressError('limit-exceeded', `an extension may register ${LIMITS.registrations} things at most`)
    }
  }
  const answerOf = (member: string): Answer => {
    const answer = answers[member]
    if (answer) return answer
    throw new SongstressError('not-available', `The mock host has no answer for ${member}: give one in createMockHost({ answers: { '${member}': ... } }).`)
  }
  const older = olderThanStores(options.versions)
  const reads = readsAs(side, options.versions)
  /** A call that reaches the server: an older server refuses what it lacks, there. */
  const serve = (member: string, args: readonly unknown[]): unknown => {
    const refused = older(member, args)
    if (refused) throw refused
    return ask(answerOf(member), args)
  }
  const device = side === 'client' && !before0118(options.versions?.app) ? createDevice(serve) : null
  const answered = (member: string, args: readonly unknown[]) => (device?.keeps(member) ? device.answer(member, args) : ask(answerOf(member), args))
  // While the app cannot reach the server, a call that goes there fails as the apps fail it (away.ts).
  const here: Answered = {
    clientCommand: (id) => registry.all('commands.register').some((entry) => entry.id === id),
    deviceSetting: (key) => keptOnDevice(options.manifest?.contributes, key),
  }
  const bridge: HostBridge = {
    call(member, args) {
      // A mounted target's push is the bridge's own, no call of the API's.
      if (routePush(member, args)) return Promise.resolve(null)
      calls.push({ member, args })
      // What the device answers meets an older server only when it reaches it (serve): never while away.
      const refused = device?.keeps(member) ? null : older(member, args)
      if (refused) return Promise.reject(refused)
      if (registers(member)) {
        const lack = rules.lacks(member)
        if (lack !== null) {
          // Said in the test's output, as an app says it in its console.
          if (registry.unheard(member, lack)) warn(`[${extensionIdOf(options)}] ${unheardLine(member, lack)}`)
          return UNHEARD
        }
        listened(member)
        return options.answers?.[member] ? ask(answerOf(member), args) : registry.add(member, args)
      }
      if (side === 'client' && waiting >= WAITING) {
        return Promise.reject(new Error(`The app would stop the code: ${WAITING.toLocaleString('en')} calls wait at once.`))
      }
      waiting += 1
      return new Promise((resolve) => {
        rules.allow(member)
        if (device?.away() && goesToServer(member, args, here)) throw unanswered()
        resolve(answered(member, args))
      }).then(
        (value) => {
          waiting -= 1
          return reads(member, value)
        },
        (error: unknown) => {
          waiting -= 1
          throw error
        },
      )
    },
  }
  return { bridge, device }
}

/** How the mock app tells a hook of a change of its player: only to an entry listening to it, that the app would tell
 * (listed, its permission granted, no required setting empty), and nothing while the member listens privately. */
function tellerOf(registry: Parts['registry'], rules: Parts['rules'], hold: Hold, told: () => boolean): (hook: Told) => Promise<void> {
  const hears = (hook: string, args: readonly unknown[]): boolean => {
    try {
      rules.hears(hook, hold, args)
      return true
    } catch {
      return false
    }
  }
  return async ([hook, args]) => {
    const listeners = registry.all(`hooks.${hook}`)
    if (listeners.length === 0 || !told() || !hears(hook, args)) return
    for (const { handler } of [...listeners]) await ask(handler as Answer, args)
  }
}

/** Why `emit` has no listener to tell: the entry never registered one, or its register was refused. */
const nothingListens = (hook: string, lack: Lack | undefined): string => {
  if (lack === undefined) return `Nothing listens to ${hook}: the entry did not call songstress.hooks.${hook}.`
  const why = lack.asked
    ? `the ${lack.permission} permission is not granted here (host.setGranted)`
    : `songstress.json does not ask for the ${lack.permission} permission: add "${lack.permission}" to its permissions`
  return `Nothing listens to ${hook}: its listener is unheard, as ${why}.`
}

const slot = globalThis as { [HOST_KEY]?: HostBridge }
/** Which start of the entry the host is in, counted on its bridge at each start again in place (ui/stores.ts reads it). */
const START = Symbol.for('songstress.host.start')

/** The entry's code stopped, as Songstress stops it to start it again or to switch it off: every registration it made
 * ends, and the SDK's own listeners with them; its stores listen again in the next start (ui/stores.ts, startOf). */
function stopped(registry: Parts['registry'], bridge: HostBridge): void {
  registry.clear()
  const start = bridge as unknown as Record<symbol, number>
  start[START] = (start[START] ?? 0) + 1
}

/** Puts a mock Songstress in place, for the entry a test then imports.
 * @param options - The manifest, the settings, the network, answers for other calls, and the side.
 * @returns The mock host: fire hooks, run commands, read every call. `remove()` takes it away.
 * @example
 * ```ts
 * import { createMockHost, type MockManifest } from 'songstress/testing'
 *
 * declare const manifest: MockManifest // your songstress.json, as you import it
 * declare const entry: string // the path of the entry under test
 *
 * const host = createMockHost({ manifest })
 * await import(entry) // the entry registers as it loads
 * await host.emit(
 *   'onScrobble',
 *   { id: 's1', title: 'Blue in Green', artist: 'Miles Davis' },
 *   { userId: 'ana', playedAt: '2026-01-01T20:00:00Z' },
 * )
 * console.log(host.calls)
 * host.remove()
 * ```
 */
export function createMockHost(options: MockHostOptions = {}): MockHost {
  holdRange(options)
  const side = options.side ?? 'server'
  const calls: MockCall[] = []
  const requests: MockRequest[] = []
  const older = before0118(side === 'client' ? options.versions?.app : options.versions?.server) ? side : null
  const registry = createRegistry(older, (text) => warn(`[${extensionIdOf(options)}] ${text}`))
  const grants = createGrants(options.granted, options.library?.yes, before0118(options.versions?.server) ? MEMBER_GRANTED_BEFORE_0118 : MEMBER_GRANTED)
  const rules = createRules(side, options.manifest, grants, options.hosts)
  const sent = createSent(rules.declared, rules.lists)
  const surfaces = createSurfaces(options.manifest?.contributes as Readonly<Record<string, unknown>> | undefined, side)
  // A read by id finds the player's songs too, as a play action does (the player is made below; read when asked).
  const library = createLibrary(options.library ?? {}, grants.yesTo, () => MEMBER, side, () => player.known())
  const telling = {
    holds: (permission: PermissionName, userId: string) => rules.asks(permission) && grants.holds(permission, userId),
    playing: (userId: string) => playingTold(options.library ?? {}, grants.yesTo, userId),
    ...(older ? { olderMenus: older } : {}),
  }
  const settings = createSettings(options.settings, options.manifest?.contributes)
  const saved = createSaves(side, settings, options.manifest?.contributes)
  const hold = holdFor(side, settings)
  const adminsAlone = adminsOnly(options.manifest?.contributes, options.admins)
  // The player tells code what changed, whoever changed it, as the app tells it.
  const player = createPlayer(
    options.player,
    tellerOf(registry, rules, hold, () => telling.playing(MEMBER)),
    () => options.library?.privately?.includes(MEMBER) === true,
    (to) => mayOpen(options.manifest, to),
  )
  const files = createFiles(() => MEMBER)
  const store = createStores(side)
  const announce = async (change: { key?: string; revision?: number }) => {
    for (const { handler } of [...registry.all('storage.onChange')]) await ask(handler as Answer, [change])
    await settledMounts()
  }
  // A server before 0.1.16 announces nothing.
  const told = (change: { key?: string; revision?: number }) => {
    if (!before0116(options.versions?.server)) void Promise.resolve().then(() => announce(change))
  }
  // The app tells its code when it can reach the server, or no longer can (useAppEvents.ts's onConnectionChange);
  // resolves once what the hook set off has shown.
  const connection = async (online: boolean) => {
    await tellerOf(registry, rules, hold, () => true)(['onConnectionChange', [online]])
    await settledMounts()
  }
  // What `ui.refresh` names renders again where the test holds it, as in each app the member has open (SPEC.md
  // section 10, Live): the server's names the member; client code's is its own app's. None named on the server: none.
  const refreshed = (target: unknown, user?: ForUser): Promise<void> | undefined => {
    if (side === 'client') return refreshShown(bridge, target, undefined)
    if (user?.userId) return refreshShown(bridge, target, user.userId)
    return undefined
  }
  const { bridge, device } = createBridge({ store, told, options, side, requests, registry, rules, settings, adminsAlone }, calls, {
    ...sent.answers,
    ...surfaces.answers,
    ...library.answers,
    ...player.answers,
    ...files.answersFor(side),
    'ui.refresh': refreshed,
  })
  slot[HOST_KEY] = bridge
  const sources = createSources({ manifest: options.manifest, asks: rules.asks, holds: grants.holds })
  const carrying = createCarrier({
    songs: () => [...(options.library?.songs ?? []), ...player.known()],
    playlists: () => library.state().playlists,
    player,
  })
  carriesFor(bridge, carrying)
  return {
    calls,
    requests,
    started: sent.started,
    posts: sent.posts,
    surface: (userId) => surfaces.state(userId),
    async emit(hook, ...args) {
      rules.hears(hook, hold, args)
      const listeners = registry.all(`hooks.${hook}`)
      if (listeners.length === 0) throw new Error(nothingListens(hook, registry.lacked(`hooks.${hook}`)))
      for (const { handler } of [...listeners]) await ask(handler as Answer, args)
    },
    async setStored(key, value, options = {}) {
      const revision = value === undefined ? store.delete(key) : store.setElsewhere(key, value)
      if (!options.missed) await announce({ key, revision })
    },
    async reconnect() {
      await device?.reconnect(announce, () => connection(true))
      await announce({})
    },
    offline() {
      if (side !== 'client') throw new Error('offline() is an app’s: server code always reaches its server. Play an app with createMockHost({ side: \'client\' }).')
      if (!device) throw new Error(`offline() is an app’s of API 0.1.18 or later, which keeps a copy of the code’s stored state; this mock plays an app of ${options.versions?.app}, which keeps none.`)
      if (device.away()) return Promise.resolve()
      device.offline()
      return connection(false)
    },
    setGranted(permissions, whose = {}) {
      // What Songstress starts the entry again for: the admin's grants; in an app, the member signed in's yeses too.
      const restarts = whose.userId === undefined || (side === 'client' && whose.userId === MEMBER)
      if (grants.set(permissions, whose.userId, rules.asked()) && restarts) stopped(registry, bridge)
    },
    async disable() {
      // The server's last word to the code before it stops (lifecycle.go, lastWord): told when the manifest lists it.
      // What the listener throws reaches the test; the code stops all the same, as the server goes on.
      try {
        await tellerOf(registry, rules, hold, () => true)(['onDisable', [{ version: options.manifest?.version ?? '0.0.0', at: new Date().toISOString() }]])
      } finally {
        stopped(registry, bridge)
        switchedOff(bridge)
        // What else the server and the apps end with it: the runs still waiting (skipped), the views held open.
        sent.runs.drop()
        closeViews()
      }
    },
    async setSetting(key, value, whose = {}) {
      const changes = saved(key, value, whose.userId)
      if (changes.length === 0) return
      for (const change of changes) {
        for (const { handler } of [...registry.all('settings.onChange')]) await ask(handler as Answer, [change])
      }
      await settledMounts()
    },
    async run(command, input, given) {
      const handler = registry.one('commands.register', command) as CommandHandler
      const run = pickOf(input ?? null, { userId: MEMBER, source: sourceOf(options.manifest?.contributes, command), ...given }, telling)
      const { context } = run
      adminsAlone(command, context.userId)
      if (!fillsIn(context)) hold(`the command "${command}"`, context.userId)
      // Only a command a person ran is a press: one code ran (commands.execute) rides what is left of the last.
      if (context.source !== 'code') player.press()
      // Told the app it was run from; a server's target that led to it renders again once all it led to ends (acts.ts).
      return carrying.ran(command, async (app) => handler(run.input, { ...ranIn(app, context.source), ...context }))
    },
    get library() {
      return library.state()
    },
    get player() {
      return player.state()
    },
    navigated: player.navigated,
    press: player.press,
    files: (userId) => files.list(userId),
    async upload(command, picked, upload = {}) {
      rules.allow('storage.files.write')
      // The command first: an upload to a command not registered keeps nothing.
      const handler = registry.one('commands.register', command) as CommandHandler
      adminsAlone(command, upload.userId ?? MEMBER)
      hold(`the command "${command}"`, upload.userId ?? MEMBER)
      const kept = files.upload(picked, upload.folder, upload.userId)
      player.press()
      const context = { userId: upload.userId ?? MEMBER, source: 'upload' as const, answer: kept.map((file) => file.name), files: kept }
      return carrying.ran(command, async (app) => handler(upload.input ?? null, { ...ranIn(app, 'upload'), ...context }))
    },
    ...createWork(registry.one, rules.declared, telling, hold, sent.runs),
    async mount(kind, id, context) {
      hold(`the ${kind} "${id}"`, context?.userId ?? MEMBER)
      return mountRegistered(registry.one, rules.declared, side, kind, id, context, telling)
    },
    provider<Kind extends keyof Providers>(kind: Kind, id: string) {
      const provider = registry.one(`providers.${kind}.register`, id) as ProviderOf<Kind> & object
      // As the server's askable orders it: what the source is declared to offer first, then the settings it needs.
      return sources.asked(kind, id, settings.requires ? heldProvider(hold, id, provider) : provider)
    },
    dismiss: () => carrying.dismiss(),
    setPlay: (source, on) => sources.setPlay(source, on),
    registered: <Handler>(member: string, id?: string) => registry.one(member, id) as Handler,
    remove() {
      if (slot[HOST_KEY] === bridge) delete slot[HOST_KEY]
    },
  }
}
