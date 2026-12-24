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
import { mergePatch } from '../mergePatch'
import { API_VERSION } from '../version'
import { hmacSha256, sha256 } from './digests'
import { createFiles, type MockUpload } from './files'
import { createLibrary, type MockLibrary, type MockLibraryState, playingTold } from './library'
import { createPlayer, type MockPlayer, type MockPlayerState, type Told } from './player'
import { hostOf, reaches } from './network'
import { createGrants, type Grants, permissionStates } from './permissions'
import { PERMISSIONS } from '../manifest/schema'
import { HOOK_PERMISSIONS } from '../manifest/rules/permissions'
import { createSent, type MockPost, type MockStartedJob } from './sent'
import { createSurfaces } from './surfaces'
import type { SurfaceState } from '../ui/surface'
import { createWork, crossed, MEMBER, ranIn, type Declared, type MockJobRun, type MockJobStart, type MockRouteAnswer, type Rendered, type RenderContexts } from './work'
import { paceLists } from './lists'
import { createSettings, toldInApp, toldOnServer } from './settings'
import { mountRegistered, refreshShown, routePush, settledMounts, type Mounted } from './mounted'
import { carriesFor, createCarrier } from './acts'

/** A call the code under test made, by the member's full name ("storage.get"). */
export interface MockCall {
  /** The member's full name, as `storage.get`. */
  readonly member: string
  /** What it was called with, in order. */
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
   * is given the `userId` the code asked for, if any. */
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
   * not-available, takes no option on `storage.set` and announces nothing).
   * Left out, both are this SDK's. */
  versions?: { app?: string; server?: string }
  /** The library and the members' listening the reads answer from, and the
   * writes and asks change (API 0.1.14): pages, lyrics, plays, top lists,
   * what each plays now, playlists by owner, and each member's own yeses
   * (left out, every member said yes to everything). */
  library?: MockLibrary
  /** This device's player and queue, for client code (API 0.1.14): read, and
   * asked as the apps carry an ask out (testdata/data/player-state.json). */
  player?: MockPlayer
  /** The permissions the admin granted, of those the manifest asks for
   * (API 0.1.17). A call that needs one left out is refused, a register that
   * needs one is unheard: it registers nothing and throws nothing, and
   * `console.warn` says so once for each permission (in client code, one of
   * the five a member grants also needs that member's yes), and
   * `host.permissions` answers it `ask-admin`; a member's own yeses are
   * `library.yes`. Left out, the admin granted every permission asked for.
   * `setGranted` changes them as a test goes. */
  granted?: readonly PermissionName[]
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
   * start while the job's run waits or runs queues none: it answers that
   * run's id, as the server does. */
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
  /** Runs a command the code registered, as a person picking it would: a
   * press, unless `source` is `code` (client code ran it, which is none).
   * `context` is laid over `{ userId: 'member', source: 'menu', client }`,
   * `client` the app a mounted target that handed the command back is held
   * in, else the web (none when `source` is `code`).
   * @param command - The command's id.
   * @param input - What its handler is given as its input.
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
  /** The provider the code registered under a kind and an id.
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
  /** Runs a job the code registered, once, as Songstress runs it: with the
   * input `jobs.start` was given, for the member who started it (none for a
   * run on the job's own schedule). A run `jobs.start` queued that still
   * waits is the one that runs, with its id, and its input and member unless
   * `start` names others; while it runs, a `jobs.start` of the job answers
   * its id. Resolves to the run, with each progress it reported; rejects
   * with what the handler threw, as a failed run.
   * @param id - The job's id.
   * @param start - Its input, and the member who started it.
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
}

/** An answer of the table; called with whatever the code passed. */
type Answer = (...args: never[]) => unknown

const ask = (answer: Answer, args: readonly unknown[]) => (answer as (...given: readonly unknown[]) => unknown)(...args)

interface Registration {
  readonly id?: string
  readonly handler: unknown
}

/** A member that hands code over instead of asking for something. */
const registers = (member: string) => member.startsWith('hooks.') || member.endsWith('.register') || LISTENERS_OF.has(member)

/** The members that hand over a listener of a change. */
const LISTENERS_OF: ReadonlySet<string> = new Set(['settings.onChange', 'storage.onChange'])

/** What an entry registered, by member. */
function createRegistry() {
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
      const entry: Registration = args.length > 1 ? { id: String(args[0]), handler: args[1] } : { handler: args[0] }
      const list = all(member)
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

/** The version a kept value notes (`$version`): 0 for none. */
const versionIn = (value: unknown): number => {
  const noted = value !== null && typeof value === 'object' ? (value as { $version?: unknown }).$version : undefined
  return typeof noted === 'number' ? noted : 0
}

/** A value about to be kept over `kept`: a version only ever goes up, as on a host of 0.1.16. One that names none,
 * or a lower one, keeps the version kept. */
function versionKept(kept: unknown, value: unknown): unknown {
  const noted = versionIn(kept)
  const plain = value !== null && typeof value === 'object' && !Array.isArray(value)
  return noted > 0 && plain && versionIn(value) < noted ? { ...value, $version: noted } : value
}

/** A store in memory: one part for the extension, one for each member. */
function createStore() {
  const parts = new Map<string, Map<string, unknown>>()
  // Each key's revision, as a host of API 0.1.16 keeps it with the value.
  const revisions = new Map<string, number>()
  let last = 0
  const part = (user?: ForUser): Map<string, unknown> => {
    const name = user?.userId ?? ''
    const found = parts.get(name) ?? new Map<string, unknown>()
    parts.set(name, found)
    return found
  }
  const revisionOf = (key: string, user?: ForUser) => revisions.get(`${user?.userId ?? ''} ${key}`) ?? 0
  const moved = (key: string, user?: ForUser) => {
    last += 1
    revisions.set(`${user?.userId ?? ''} ${key}`, last)
    return last
  }
  return {
    // A copy, as on a real host: what was read can be changed without changing what is kept.
    get(key: string, user?: ForUser): unknown {
      const kept = part(user).get(key)
      return kept === undefined ? undefined : crossed(kept)
    },
    /** The value with its revision (storage.read). */
    read(key: string, user?: ForUser): { value?: unknown; revision: number } {
      const kept = part(user).get(key)
      return kept === undefined ? { revision: 0 } : { value: crossed(kept), revision: revisionOf(key, user) }
    },
    /** Merges a patch into what is kept (RFC 7396): the merged value with its revision. */
    patch(key: string, patch: JsonValue, user?: ForUser): { value?: unknown; revision: number } {
      const kept = part(user).get(key) as JsonValue | undefined
      const merged = versionKept(kept, mergePatch(kept === undefined ? undefined : (crossed(kept) as JsonValue), crossed(patch) as JsonValue)) as JsonValue
      part(user).set(key, merged)
      return { value: crossed(merged), revision: moved(key, user) }
    },
    /** Keeps a value, on the condition given (`ifRevision`): what the write came to. */
    set(key: string, value: unknown, user?: ForUser & { ifRevision?: number }): { written: boolean; revision: number; value?: unknown } {
      const at = part(user).has(key) ? revisionOf(key, user) : 0
      if (user?.ifRevision !== undefined && user.ifRevision !== at) {
        const kept = part(user).get(key)
        return kept === undefined ? { written: false, revision: at } : { written: false, revision: at, value: crossed(kept) }
      }
      part(user).set(key, crossed(versionKept(part(user).get(key), value)))
      return { written: true, revision: moved(key, user) }
    },
    delete(key: string, user?: ForUser): number {
      part(user).delete(key)
      return moved(key, user)
    },
    keys: (prefix = '', user?: ForUser) => [...part(user).keys()].filter((key) => key.startsWith(prefix)).sort(),
  }
}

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
    /** Whether `userId` said yes to a permission. */
    yesTo: held.yesTo,
    /** Refuses a member this side lacks, one whose permission the manifest does not ask for, or one the admin did
     * not grant. */
    allow(member: string): void {
      const needs = needsOf(member)
      if (needs === null) return
      if (!asks(needs)) throw new SongstressError('permission-denied', `${member} needs the permission "${needs}", which the manifest does not ask for.`)
      if (!grants(needs)) throw notGranted(member, needs)
    },
    /** What a register lacks here (SPEC.md, section 8): its permission asked for and not granted (the admin's
     * grant, and in an app the member's yes to one of the five they grant), so it registers nothing; null when it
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
     * not tell the entry of it. */
    hears(hook: string): void {
      const needs = (HOOK_PERMISSIONS[side] as Readonly<Record<string, string | null>>)[hook]
      if (needs && !grants(needs)) throw new Error(`${hook} needs the permission "${needs}", which the admin has not granted, so Songstress would never tell it.`)
      if (manifest === undefined || manifest.hooks?.[side]?.includes(hook)) return
      throw new Error(`The manifest does not list ${hook} under hooks.${side}, so Songstress would never start the entry for it.`)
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
  readonly store: ReturnType<typeof createStore>
  /** Tells every listener of storage.onChange a change, as the server announces one to the member's apps. */
  readonly told: (change: { key?: string; revision?: number }) => void
  readonly options: MockHostOptions
  readonly side: Side
  readonly requests: MockRequest[]
  readonly registry: ReturnType<typeof createRegistry>
  readonly rules: ReturnType<typeof createRules>
  readonly settings: ReturnType<typeof createSettings>
}

/** The members the mock host answers itself. */
function ownAnswers({ store, told, options, side, requests, registry, rules, settings }: Parts): Record<string, Answer> {
  const secrets = createStore()
  const info = (): HostInfo => ({
    apiVersion: options.versions?.app ?? API_VERSION,
    side,
    extension: { id: extensionIdOf(options), version: options.manifest?.version ?? '0.0.0' },
  })
  // In an app, the signed-in member's own setting; on the server, the member named.
  const setting = (key: string, user?: ForUser) => settings.get(key, user?.userId, side === 'client' ? MEMBER : user?.userId)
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
    const member = side === 'client' ? MEMBER : user?.userId
    const said = member === undefined ? undefined : (name: string) => rules.yesTo(member, name)
    return permissionStates(rules.asked(), rules.grants, said)
  }
  const execute = async (id: string, input?: unknown) => {
    const handler = registry.one('commands.register', id) as CommandHandler
    return (await handler(input, { userId: MEMBER, source: 'code' }))?.value
  }
  return {
    'storage.get': store.get,
    // In an app a write is answered with the server's order of it (API 0.1.16).
    'storage.read': store.read,
    // A patch is merged into what is kept and answered with the merged value (RFC 7396, API 0.1.16).
    'storage.patch': (key: string, patch: JsonValue, user?: ForUser) => {
      const kept = store.patch(key, patch, user)
      if (side === 'client') told({ key, revision: kept.revision })
      return kept
    },
    // A write is answered with what it came to, and in an app every app of the member hears it (API 0.1.16).
    'storage.set': (key: string, value: unknown, user?: ForUser & { ifRevision?: number }) => {
      const kept = store.set(key, value, user)
      if (side === 'client' && kept.written) told({ key, revision: kept.revision })
      return kept
    },
    'storage.delete': (key: string, user?: ForUser) => {
      const revision = store.delete(key, user)
      if (side === 'client') told({ key, revision })
    },
    'storage.keys': store.keys,
    'secrets.get': secrets.get,
    'secrets.set': secrets.set,
    'secrets.delete': secrets.delete,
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

/** The members a host before API 0.1.16 lacks, and whether a version is one of those. */
const SINCE_STORES: ReadonlySet<string> = new Set(['storage.patch', 'storage.read', 'storage.onChange'])
const before0116 = (version: string | undefined): boolean => {
  if (version === undefined) return false
  const [major = 0, minor = 0, patch = 0] = version.split('.').map((part) => Number.parseInt(part, 10) || 0)
  return major === 0 && (minor < 1 || (minor === 1 && patch < 16))
}

/** How an older app or server refuses what it lacks (MockHostOptions.versions): an older app ends the code for a
 * call it does not know (here, an error that says so), an older server answers it not-available and takes no option
 * on storage.set. */
function olderThanStores(versions: MockHostOptions['versions']): (member: string, args: readonly unknown[]) => Error | null {
  return (member, args) => {
    if (before0116(versions?.app) && SINCE_STORES.has(member)) return new Error(`The app would stop the code: an app of API ${versions?.app} knows no ${member}.`)
    if (!before0116(versions?.server)) return null
    if (member === 'storage.patch' || member === 'storage.read') return new SongstressError('not-available', `${member} is not something the server answers for client code`)
    if (member === 'storage.set' && args.length > 2) return new SongstressError('invalid', 'client code names no member')
    return null
  }
}

/** The bridge the SDK calls: registrations answer at once, as on a real host; everything else with a promise. */
function createBridge(parts: Parts, calls: MockCall[], more: Readonly<Record<string, Answer>>): HostBridge {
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
  }
  const answerOf = (member: string): Answer => {
    const answer = answers[member]
    if (answer) return answer
    throw new SongstressError('not-available', `The mock host has no answer for ${member}: give one in createMockHost({ answers: { '${member}': ... } }).`)
  }
  const older = olderThanStores(options.versions)
  return {
    call(member, args) {
      // A mounted target's push is the bridge's own, no call of the API's.
      if (routePush(member, args)) return Promise.resolve(null)
      calls.push({ member, args })
      const refused = older(member, args)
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
        resolve(ask(answerOf(member), args))
      }).finally(() => {
        waiting -= 1
      })
    },
  }
}

/** How the mock app tells a hook of a change of its player: only to an entry listening to it, that the app would tell
 * (listed, its permission granted), and nothing while the member listens privately. */
function tellerOf(registry: Parts['registry'], rules: Parts['rules'], told: () => boolean): (hook: Told) => Promise<void> {
  const hears = (hook: string): boolean => {
    try {
      rules.hears(hook)
      return true
    } catch {
      return false
    }
  }
  return async ([hook, args]) => {
    const listeners = registry.all(`hooks.${hook}`)
    if (listeners.length === 0 || !told() || !hears(hook)) return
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
  const side = options.side ?? 'server'
  const calls: MockCall[] = []
  const requests: MockRequest[] = []
  const registry = createRegistry()
  const grants = createGrants(options.granted, options.library?.yes)
  const rules = createRules(side, options.manifest, grants, options.hosts)
  const sent = createSent(rules.declared, rules.lists)
  const surfaces = createSurfaces(options.manifest?.contributes as Readonly<Record<string, unknown>> | undefined, side)
  const library = createLibrary(options.library ?? {}, grants.yesTo, () => MEMBER, side)
  const telling = { asks: rules.asks, playing: (userId: string) => playingTold(options.library ?? {}, grants.yesTo, userId) }
  // The player tells code what changed, whoever changed it, as the app tells it.
  const player = createPlayer(options.player, tellerOf(registry, rules, () => telling.playing(MEMBER)))
  const files = createFiles(() => MEMBER)
  const store = createStore()
  const announce = async (change: { key?: string; revision?: number }) => {
    for (const { handler } of [...registry.all('storage.onChange')]) await ask(handler as Answer, [change])
    await settledMounts()
  }
  // A server before 0.1.16 announces nothing.
  const told = (change: { key?: string; revision?: number }) => {
    if (!before0116(options.versions?.server)) void Promise.resolve().then(() => announce(change))
  }
  const settings = createSettings(options.settings, options.manifest?.contributes)
  // What `ui.refresh` names renders again where the test holds it, as in each app the member has open (SPEC.md
  // section 10, Live): the server's names the member; client code's is its own app's. None named on the server: none.
  const refreshed = (target: unknown, user?: ForUser): Promise<void> | undefined => {
    if (side === 'client') return refreshShown(bridge, target, undefined)
    if (user?.userId) return refreshShown(bridge, target, user.userId)
    return undefined
  }
  const bridge = createBridge({ store, told, options, side, requests, registry, rules, settings }, calls, {
    ...sent.answers,
    ...surfaces.answers,
    ...library.answers,
    ...player.answers,
    ...files.answersFor(side),
    'ui.refresh': refreshed,
  })
  slot[HOST_KEY] = bridge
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
      rules.hears(hook)
      const listeners = registry.all(`hooks.${hook}`)
      if (listeners.length === 0) throw new Error(nothingListens(hook, registry.lacked(`hooks.${hook}`)))
      for (const { handler } of [...listeners]) await ask(handler as Answer, args)
    },
    async setStored(key, value, options = {}) {
      const revision = value === undefined ? store.delete(key) : store.set(key, value).revision
      if (!options.missed) await announce({ key, revision })
    },
    reconnect: () => announce({}),
    setGranted(permissions, whose = {}) {
      // What Songstress starts the entry again for: the admin's grants; in an app, the member signed in's yeses too.
      const restarts = whose.userId === undefined || (side === 'client' && whose.userId === MEMBER)
      if (grants.set(permissions, whose.userId, rules.asked()) && restarts) registry.clear()
    },
    async setSetting(key, value, whose = {}) {
      // What settings.get answers the code told: in an app the member signed in, on the server the member named.
      const answers = () => settings.get(key, whose.userId, side === 'client' ? MEMBER : whose.userId)
      const before = answers()
      settings.set(key, value, whose.userId)
      const mine = whose.userId === undefined || whose.userId === MEMBER
      const change = side === 'client' ? toldInApp(options.manifest?.contributes, key, answers(), mine) : toldOnServer(key, whose.userId, before, answers())
      if (!change) return
      for (const { handler } of [...registry.all('settings.onChange')]) await ask(handler as Answer, [change])
      await settledMounts()
    },
    async run(command, input, context) {
      const handler = registry.one('commands.register', command) as CommandHandler
      // Only a command a person ran is a press: one code ran (commands.execute) rides what is left of the last.
      if (context?.source !== 'code') player.press()
      // Told the app it was run from; a server's target that led to it renders again once all it led to ends (acts.ts).
      return carrying.ran(command, async (app) => handler(input, { userId: MEMBER, source: 'menu', ...ranIn(app, context?.source), ...context }))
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
      const kept = files.upload(picked, upload.folder, upload.userId)
      player.press()
      const context = { userId: upload.userId ?? MEMBER, source: 'upload' as const, answer: kept.map((file) => file.name), files: kept }
      return carrying.ran(command, async (app) => handler(upload.input, { ...ranIn(app, 'upload'), ...context }))
    },
    ...createWork(registry.one, rules.declared, telling, sent.runs),
    mount: (kind, id, context) => mountRegistered(registry.one, rules.declared, side, kind, id, context, telling),
    provider: <Kind extends keyof Providers>(kind: Kind, id: string) => registry.one(`providers.${kind}.register`, id) as ProviderOf<Kind>,
    registered: <Handler>(member: string, id?: string) => registry.one(member, id) as Handler,
    remove() {
      if (slot[HOST_KEY] === bridge) delete slot[HOST_KEY]
    },
  }
}
