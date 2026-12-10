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
import { createPlayer, type MockPlayer, type MockPlayerState } from './player'
import { hostOf, reaches } from './network'
import { createSent, type MockPost, type MockStartedJob } from './sent'
import { createSurfaces } from './surfaces'
import type { SurfaceState } from '../ui/surface'
import { createWork, crossed, MEMBER, type Declared, type MockJobRun, type MockJobStart, type MockRouteAnswer, type Rendered, type RenderContexts } from './work'
import { mountRegistered, routePush, settledMounts, type Mounted } from './mounted'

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
   * input, how long it waits first and who asked. Run one with `runJob`. */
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
  /** Runs a command the code registered, as a person picking it would: a
   * press, unless `source` is `code` (client code ran it, which is none).
   * `context` is laid over `{ userId: 'member', source: 'menu' }`.
   * @param command - The command's id.
   * @param input - What its handler is given as its input.
   * @param context - Laid over `{ userId: 'member', source: 'menu' }`.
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
   * run on the job's own schedule). Resolves to the run, with each progress
   * it reported; rejects with what the handler threw, as a failed run.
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
  /** This device's player and queue as they are now (API 0.1.14). */
  readonly player: MockPlayerState
  /** Every page `ui.navigate` opened, in order. */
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
  const all = (member: string): Registration[] => {
    const list = kept.get(member) ?? []
    kept.set(member, list)
    return list
  }
  return {
    all,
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

/** What the manifest lets through. With no manifest, everything of the side's API. */
function createRules(side: Side, manifest: MockManifest | undefined) {
  const table: Readonly<Record<string, Needs>> = API_PERMISSIONS[side]
  const asked: { readonly [name: string]: unknown } = { ...manifest?.permissions }
  return {
    /** Whether the manifest asks for `permission`; with no manifest, everything is asked for. */
    asks: (permission: string): boolean => manifest === undefined || permission in asked,
    /** Refuses a member this side lacks, or one whose permission the manifest does not ask for. */
    allow(member: string): void {
      const needs = table[member]
      if (needs === undefined) throw new SongstressError('not-available', `${member} is not in the ${side} entry's API.`)
      // A request is judged by its address, in reach().
      if (manifest === undefined || needs === null || needs === 'network' || needs in asked) return
      throw new SongstressError('permission-denied', `${member} needs the permission "${needs}", which the manifest does not ask for.`)
    },
    /** Refuses a request to a host the manifest's `network` permission does not name. */
    reach(url: string): void {
      if (manifest === undefined || 'network.local' in asked) return
      const hosts = (asked.network as { hosts?: readonly string[] } | undefined)?.hosts ?? []
      if (reaches(hosts, url)) return
      const where = hostOf(url) || url
      throw new SongstressError('permission-denied', `A request to ${where} is refused: the manifest's "network" permission does not name that host.`)
    },
    /** Whether the manifest lists a hook for a side; every hook when no manifest was given. */
    lists: (where: 'server' | 'client', hook: string): boolean => manifest === undefined || manifest.hooks?.[where]?.includes(hook) === true,
    /** Refuses a hook the manifest does not list: Songstress would not start the entry for it. */
    hears(hook: string): void {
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
}

/** The members the mock host answers itself. */
function ownAnswers({ store, told, options, side, requests, registry, rules }: Parts): Record<string, Answer> {
  const secrets = createStore()
  const info = (): HostInfo => ({
    apiVersion: options.versions?.app ?? API_VERSION,
    side,
    extension: { id: options.manifest?.id ?? 'mock.extension', version: options.manifest?.version ?? '0.0.0' },
  })
  const setting = (key: string, user?: ForUser) => {
    const held = options.settings?.[key]
    return typeof held === 'function' ? held(user?.userId) : held
  }
  const fetch = async (url: string, request: NetRequest = {}): Promise<NetResponse> => {
    requests.push({ url, request })
    rules.reach(url)
    if (!options.fetch) throw new SongstressError('failed', `The mock host has no network: give createMockHost a "fetch" to answer ${url}.`)
    return { status: 200, url, headers: {}, body: '', ...(await options.fetch(url, request)) }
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
    'commands.execute': execute,
    // A notice and a render again reach no app here: each is in `calls`, for
    // a test to look at.
    'ui.notify': () => undefined,
    'ui.refresh': () => undefined,
  }
}

/** The reads an app counts before they leave it (the apps' sandbox/lists.ts): the catalogue's lists, a song's
 * lyrics, the member's history and top, and the extension's own files read and listed. */
const LISTS: ReadonlySet<string> = new Set([
  'library.listSongs',
  'library.listAlbums',
  'library.listArtists',
  'library.listGenres',
  'library.listPlaylists',
  'library.getLyrics',
  'listening.history',
  'listening.top',
  'storage.files.read',
  'storage.files.list',
])
/** Those reads at once, and out at once; the listeners of one hook; the calls that may wait for their answers. */
const LISTS_AT_ONCE = 10
const LISTS_OUT = 2
const LISTENERS = 64
const WAITING = 1024

/** In an app, LISTS ten at once, then one a second, two out at once at most: a third is refused, not queued. */
function paceLists(answers: Record<string, Answer>): void {
  let left = LISTS_AT_ONCE
  let at = Date.now()
  let out = 0
  for (const name of LISTS) {
    const read = answers[name]
    if (!read) continue
    answers[name] = async (...args: unknown[]) => {
      const now = Date.now()
      left = Math.min(LISTS_AT_ONCE, left + (now - at) / 1000)
      at = now
      if (left < 1) throw new SongstressError('limit-exceeded', `${name}: more lists than this app takes in a second`)
      if (out >= LISTS_OUT) throw new SongstressError('limit-exceeded', `${name}: two lists at once at most; ask the next once one has answered`)
      left -= 1
      out += 1
      try {
        return await (read as (...given: unknown[]) => unknown)(...args)
      } finally {
        out -= 1
      }
    }
  }
}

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
        rules.allow(member)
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
  const rules = createRules(side, options.manifest)
  const sent = createSent(rules.declared, rules.lists)
  const surfaces = createSurfaces(options.manifest?.contributes as Readonly<Record<string, unknown>> | undefined, side)
  const library = createLibrary(options.library, () => MEMBER, side)
  const player = createPlayer(options.player)
  const files = createFiles(() => MEMBER)
  const telling = { asks: rules.asks, playing: (userId: string) => playingTold(options.library ?? {}, userId) }
  const store = createStore()
  const announce = async (change: { key?: string; revision?: number }) => {
    for (const { handler } of [...registry.all('storage.onChange')]) await ask(handler as Answer, [change])
    await settledMounts()
  }
  // A server before 0.1.16 announces nothing.
  const told = (change: { key?: string; revision?: number }) => {
    if (!before0116(options.versions?.server)) void Promise.resolve().then(() => announce(change))
  }
  const bridge = createBridge({ store, told, options, side, requests, registry, rules }, calls, {
    ...sent.answers,
    ...surfaces.answers,
    ...library.answers,
    ...player.answers,
    ...files.answersFor(side),
  })
  slot[HOST_KEY] = bridge
  return {
    calls,
    requests,
    started: sent.started,
    posts: sent.posts,
    surface: (userId) => surfaces.state(userId),
    async emit(hook, ...args) {
      rules.hears(hook)
      const listeners = registry.all(`hooks.${hook}`)
      if (listeners.length === 0) throw new Error(`Nothing listens to ${hook}: the entry did not call songstress.hooks.${hook}.`)
      for (const { handler } of [...listeners]) await ask(handler as Answer, args)
    },
    async setStored(key, value, options = {}) {
      const revision = value === undefined ? store.delete(key) : store.set(key, value).revision
      if (!options.missed) await announce({ key, revision })
    },
    reconnect: () => announce({}),
    async run(command, input, context) {
      const handler = registry.one('commands.register', command) as CommandHandler
      // Only a command a person ran is a press: one code ran (commands.execute) rides what is left of the last.
      if (context?.source !== 'code') player.press()
      return (await handler(input, { userId: MEMBER, source: 'menu', ...context })) ?? undefined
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
      return (await handler(upload.input, context)) ?? undefined
    },
    ...createWork(registry.one, rules.declared, telling),
    mount: (kind, id, context) => mountRegistered(registry.one, rules.declared, side, kind, id, context, telling),
    provider: <Kind extends keyof Providers>(kind: Kind, id: string) => registry.one(`providers.${kind}.register`, id) as ProviderOf<Kind>,
    registered: <Handler>(member: string, id?: string) => registry.one(member, id) as Handler,
    remove() {
      if (slot[HOST_KEY] === bridge) delete slot[HOST_KEY]
    },
  }
}
