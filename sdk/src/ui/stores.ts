import type { JsonValue } from '../api/common'
import type { StorageChange } from '../api/data'
import { asJson, diffPatch, mergePatch } from '../mergePatch'
import { callHost } from './runtime/bridge'
import { sandbox } from './runtime/globals'
import { hooks as preact } from './runtime/preact'
import { createVanillaStore as createVanilla, shallowEqual, type VanillaStore } from './runtime/zustand'

// State shared beyond one component (SPEC.md section 10, "State"), on
// zustand's vanilla store, bundled into the SDK:
// `createStore` for the components of one surface, `createStoredStore` for
// state kept in the member's part of the store and live on every surface of
// the extension, in every app of theirs, and after a write by its server code;
// `useStore` reads either in a component. The host announces a change to a
// member's key (`storage.onChange`, API 0.1.16) with the server's order of
// that write, and a stored store reads it again unless it already holds that
// order or a newer write of its own. A host that announces nothing leaves it
// as `useStored` always was: read when a component shows it.

/** A store: state outside any one component, which every component that
 * reads it with `useStore` follows. zustand's vanilla store. */
export interface StateStore<State> {
  /** The state now. */
  getState(): State
  /** The state the initializer made. */
  getInitialState(): State
  /** Changes the state: an object is merged into it (a function of the state
   * may answer one), `replace` puts it in place of the state. Every
   * component that reads a part that changed renders again. */
  setState(partial: State | Partial<State> | ((state: State) => State | Partial<State>), replace?: boolean): void
  /** Hears each change; answers what stops it. */
  subscribe(listener: (state: State, previous: State) => void): () => void
}

/** What makes a store's first state: given how to set it, read it, and the
 * store itself (zustand's state creator). */
export type StoreInitializer<State> = (set: StateStore<State>['setState'], get: () => State, store: StateStore<State>) => State

/** A store kept in the member's part of the extension's store, and live. */
export interface StoredStore<State> extends StateStore<State> {
  /** The key it is kept under. */
  readonly key: string
  /** Its reads of what is kept (zustand's `persist`): `rehydrate()` reads it
   * again now, `hasHydrated()` says whether a first read has answered,
   * `hasConfirmed()` whether the server has every change it made. */
  readonly persist: StoredStorePersist<State>
}

/** How a stored store reads what is kept. */
export interface StoredStorePersist<State> {
  /** Reads what is kept again, now: after a read on its way that started earlier, once more. */
  rehydrate(): Promise<void>
  /** Whether a first read has answered (or failed, and said so); it stays so through later reads. */
  hasHydrated(): boolean
  /** Hears each read start; answers what stops it. */
  onHydrate(listener: (state: State) => void): () => void
  /** Hears each read end; answers what stops it. */
  onFinishHydration(listener: (state: State) => void): () => void
  /** Whether the server has every change made on this device to what it shows (API 0.1.18): false while the app
   * answers it from its copy on the device, its changes waiting there for the server (the app cannot reach it), and
   * true once an answer of the server's shows. As its last answer said: true before any, and in an app before 0.1.18. */
  hasConfirmed(): boolean
  /** Hears what it shows confirmed, after it was not: once each time, with the state then, once the server's answer
   * shows (API 0.1.18). Answers what stops it. */
  onConfirm(listener: (state: State) => void): () => void
}

/** How a stored store keeps its state. */
export interface StoredStoreOptions<State, Kept extends JsonValue = JsonValue> {
  /** What of the state is kept: by default every field that is no function. */
  partialize?: (state: State) => Kept
  /** The shape of what is kept, a whole number from 1: a value of an older one
   * is handed to `migrate` and kept again in the new shape. Noted in the value
   * itself, as its field `$version`, so the value and its version are written
   * and read as one (an object state only; a value with none is version 0, so
   * server code that writes a versioned key writes `$version` too). */
  version?: number
  /** Makes what was kept in an older `version` (0: none noted) the new shape. If
   * it throws, the store shows its first state and writes nothing over what is kept. */
  migrate?: (kept: unknown, version: number) => Kept | Promise<Kept>
}

/** The actions a store's state carries beside its data: functions made from
 * how to set the data and read it (zustand's `combine`), so the state's type
 * is the data's and the actions', inferred with no annotation. */
export type StoreActions<Data, Actions> = (set: StateStore<Data>['setState'], get: () => Data) => Actions

/**
 * A store of state shared by the components of one surface, or of every
 * surface the client entry draws (zustand's vanilla store, inside the SDK).
 * Defined once, at the module's top level; read with `useStore`, written with
 * `setState` or the actions it carries. Its type is inferred from `initial`
 * and the actions; zustand's own form, a function of `set`, `get` and the
 * store, is taken too (name its type: `createStore<State>((set) => ...)`).
 * @param initial - The first state: its data.
 * @param actions - The functions its state carries beside the data, made from `set` and `get`.
 * @example
 * ```tsx
 * import { Button, Text, Stack, createStore, useStore } from 'songstress/ui'
 *
 * const counter = createStore({ count: 0 }, (set) => ({ add: () => set((state) => ({ count: state.count + 1 })) }))
 *
 * export function Counter() {
 *   const count = useStore(counter, (state) => state.count)
 *   return (
 *     <Stack>
 *       <Text>{`Pressed ${count} times`}</Text>
 *       <Button title="Add" onPress={() => counter.getState().add()} />
 *     </Stack>
 *   )
 * }
 * ```
 */
export function createStore<State extends object>(initializer: StoreInitializer<State>): StateStore<State>
export function createStore<Data extends object, Actions extends object = Record<never, never>>(initial: Data, actions?: StoreActions<Data, Actions>): StateStore<Data & Actions>
export function createStore(initial: object, actions?: StoreActions<object, object>): StateStore<object> {
  return createVanilla<object>(initializerOf(initial, actions)) as StateStore<object>
}

/** The initializer zustand is given: the author's own, or the data with its actions. */
function initializerOf<State>(initial: unknown, actions?: StoreActions<object, object>): StoreInitializer<State> {
  if (typeof initial === 'function') return initial as StoreInitializer<State>
  return (set, get) => ({ ...(initial as object), ...actions?.(set as never, get as never) }) as State
}

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value)

/** Where a versioned stored store notes the shape of what it keeps: a field of the value itself, so the value and
 * its version are written and read as one (API 0.1.16). */
const VERSION_FIELD = '$version'

/** The version a kept value notes: 0 for none. */
const notedIn = (value: JsonValue | undefined): number => (isObject(value) && typeof value[VERSION_FIELD] === 'number' ? value[VERSION_FIELD] : 0)

/** A kept object without its `$version`. */
const withoutVersion = (value: Record<string, unknown>): Record<string, JsonValue> =>
  Object.fromEntries(Object.entries(value).filter(([name]) => name !== VERSION_FIELD)) as Record<string, JsonValue>

/** The stored stores of this bundle by key, each with the host it was made under: what an announcement reaches. */
const stores = new Map<string, Set<Announced>>()

/** One stored store as an announcement, or a write of another store of its key, reaches it. */
interface Announced {
  host: unknown
  heard(revision: number | undefined): void
}

/** The host the bundle listens to for announcements, and that ask: made once for each host, before a store's first
 * read, so no change is missed between a read and the listening. Answers whether the host speaks API 0.1.16 (reads
 * with revisions, writes on condition, announcements). A sandbox has one host for its life; a test puts a new mock
 * host in place. */
let listeningTo: unknown = null
let listenedIn: unknown = undefined
let listened: Promise<boolean> = Promise.resolve(false)

/** The host in place now (the bridge's own slot). */
const hostNow = (): unknown => (globalThis as Record<symbol, unknown>)[Symbol.for('songstress.host')]

/** Which start of the entry a host is in, for a host that starts it again in place, ending what it registered (the
 * mock host's setGranted, testing/host.ts): the stores' listener was among that, so they listen again. An app starts
 * the code again in a realm of its own, the SDK with it, and says none. */
const startOf = (host: unknown): unknown => (host as Record<symbol, unknown> | null | undefined)?.[Symbol.for('songstress.host.start')]

/** The API version a host says it speaks, as three numbers. */
const versionOf = (text: unknown): number[] => (typeof text === 'string' ? text.split('.').map((part) => Number.parseInt(part, 10) || 0) : [0, 0, 0])

/** Whether `have` is `need` or later. */
function atLeast(have: number[], need: number[]): boolean {
  for (let at = 0; at < need.length; at++) {
    if ((have[at] ?? 0) !== need[at]) return (have[at] ?? 0) > (need[at] ?? 0)
  }
  return true
}

/** The first API whose hosts read with revisions, write on condition and announce a change to a member's key. */
const ANNOUNCED_FROM = [0, 1, 16]

/** Listens to the host's announcements, once for each host and each start of the entry it is in (startOf), when it
 * makes them: an older host makes none, and the stores read when a component shows them. */
function listen(): Promise<boolean> {
  const host = hostNow()
  if (listeningTo === host && listenedIn === startOf(host)) return listened
  listeningTo = host
  listenedIn = startOf(host)
  listened = callHost('host.info', [])
    .then(async (info) => {
      if (!atLeast(versionOf((info as { apiVersion?: unknown } | null)?.apiVersion), ANNOUNCED_FROM)) return false
      await callHost('storage.onChange', [heard])
      return true
    })
    .catch(() => false)
  return listened
}

/** An announcement: one key's stores, or every store when the app may have missed some (it reconnected). A store
 * made under another host (an earlier test's) hears nothing. */
function heard(change: StorageChange): void {
  const keyed = typeof change?.key === 'string'
  const revision = keyed && typeof change.revision === 'number' ? change.revision : undefined
  const reached = keyed ? [...(stores.get(change.key!) ?? [])] : [...stores.values()].flatMap((set) => [...set])
  for (const store of reached) if (store.host === hostNow()) store.heard(revision)
}

/** Says in the log what went wrong with a store's key, and what it does now. */
const says = (who: string, what: string, error: unknown) => sandbox.console.warn(`${who}: ${what}: ${error instanceof Error ? error.message : String(error)}`)

/** What a read or a write answers on a host of 0.1.16: the value kept, with its revision; from a server of 0.1.18, for
 * a write it applied before (sent again with the same id), `repeated` and the key as it is now; from an app of 0.1.18
 * that answered from its copy on the device, changes made there waiting for the server, `confirmed: false`. */
interface Answered {
  value?: JsonValue
  revision?: number
  repeated?: boolean
  confirmed?: boolean
}

/** Each stored store's watchers of its word on whether the server has its changes (useConfirmed): told each change. */
const confirmWatchers = new WeakMap<object, Set<() => void>>()

/** Watches a stored store's word on whether the server has its changes; answers what stops it. */
function watchConfirmed(store: object, watcher: () => void): () => void {
  const watchers = confirmWatchers.get(store) ?? new Set()
  confirmWatchers.set(store, watchers)
  watchers.add(watcher)
  return () => void watchers.delete(watcher)
}

/** One send of what a stored store changed: a call with its write's id (API 0.1.18), made again as it is while its
 * answer is unknown, so the server recognises it when it applied it before. */
interface Send {
  readonly call: 'storage.delete' | 'storage.set' | 'storage.patch'
  readonly args: readonly unknown[]
  /** What it showed of what is kept when it was made: what its answer is taken over. */
  readonly value: JsonValue | undefined
  readonly removes: boolean
  readonly writesWhole: boolean
  readonly patches: boolean
  /** The app speaks 0.1.16: its answers' revisions order them. In an older app every read is at none. */
  readonly speaks: boolean
  /** The revision the store held when it was last sent. */
  at: number
}

/** A sender of its own for each stored store, as the server takes a write's id: 16 random bytes, in hex. */
function newSender(): string {
  const bytes = new Uint8Array(16)
  const random = (globalThis as { crypto?: { getRandomValues?(array: Uint8Array): Uint8Array } }).crypto
  if (random?.getRandomValues) random.getRandomValues(bytes)
  else for (let at = 0; at < bytes.length; at++) bytes[at] = Math.floor(Math.random() * 256)
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
}

/** The codes of a call the server refused: it applied nothing, so the change is sent again from what shows. Any
 * other failure (a lost answer, the server away) may have been applied: that send is made again as it is. */
const REFUSALS: ReadonlySet<unknown> = new Set(['invalid', 'limit-exceeded', 'permission-denied', 'not-available'])
const refused = (error: unknown): boolean => REFUSALS.has((error as { code?: unknown } | null)?.code)

const revisionIn = (answer: Answered | undefined): number => (typeof answer?.revision === 'number' && Number.isFinite(answer.revision) ? answer.revision : 0)

/** A state with a change made on it, as zustand's `setState` makes it: an updater runs here once. */
function applied<State>(state: State, partial: unknown, replace?: boolean): State {
  const next = typeof partial === 'function' ? (partial as (state: State) => unknown)(state) : partial
  return (replace || !isObject(next) ? next : Object.assign({}, state, next)) as State
}

/** Whether each host's server merges patches (`storage.patch`): learnt from its own answer, never assumed. A
 * server before 0.1.16 answers not-available, and the stores of that host keep as `useStored` did before. */
const patching = new WeakMap<object, boolean>()

const serverPatches = (): boolean => {
  const host = hostNow()
  return typeof host === 'object' && host !== null ? patching.get(host) !== false : true
}

const notPatching = () => {
  const host = hostNow()
  if (typeof host === 'object' && host !== null) patching.set(host, false)
}

/** Whether a call failed because the server has no such call (an older server). */
const notAvailable = (error: unknown): boolean => (error as { code?: unknown } | null)?.code === 'not-available'

/** How a stored store's state and what it keeps meet. */
interface Shape<State> {
  /** The state from what is kept (undefined: nothing kept), over the state as it is and its first state. */
  from(kept: JsonValue | undefined, current: State, first: State): State
  /** What is kept of a state, as JSON keeps it (asJson): a field that holds undefined is none. */
  keep(state: State): JsonValue | undefined
  /** Its value is one value, written whole (`useStored`): a patch would drop a field it holds as null. */
  whole?: boolean
}

/**
 * A store kept in the signed-in member's part of the extension's store under
 * `key`, and live: every surface of the extension that reads it (a page, a
 * panel, an overlay, a status item), the member's other apps, and the
 * extension's server code (`storage.set(key, value, { userId })`) change it
 * for all of them, with no message of the extension's own. Defined once, at
 * the module's top level; read with `useStore`, written with `setState`. What
 * is kept is plain JSON under the key, which the server's code and
 * `useStored` read as it is. It reads what is kept when a component first
 * shows it (`useHydrated` says when that answered; a write made meanwhile
 * wins), and again when the app announces a change or reconnects. It needs
 * the `storage` permission, and runs in client code.
 * @param key - Where it is kept.
 * @param initial - The first state, its data: what it holds until it is read, and while nothing is kept.
 * @param actions - The functions its state carries beside the data, made from `set` and `get` (optional).
 * @param options - What of it is kept, and its shape's version.
 * @example
 * ```tsx
 * import { Button, Text, Stack, createStoredStore, useStore } from 'songstress/ui'
 *
 * export const prefs = createStoredStore('prefs', { pet: 'prince', shown: true })
 *
 * // A page sets it; an overlay that reads it follows at once, in every app of the member's.
 * export function Chooser() {
 *   const pet = useStore(prefs, (state) => state.pet)
 *   return (
 *     <Stack>
 *       <Text>{`With you: ${pet}`}</Text>
 *       <Button title="Choose Reyna" onPress={() => prefs.setState({ pet: 'reyna' })} />
 *     </Stack>
 *   )
 * }
 * ```
 */
export function createStoredStore<Data extends object, Actions extends object>(
  key: string,
  initial: Data,
  actions: StoreActions<Data, Actions>,
  options?: StoredStoreOptions<Data & Actions>,
): StoredStore<Data & Actions>
export function createStoredStore<State extends object>(key: string, initial: State | StoreInitializer<State>, options?: StoredStoreOptions<State>): StoredStore<State>
export function createStoredStore(
  key: string,
  initial: object,
  actionsOrOptions?: StoreActions<object, object> | StoredStoreOptions<object>,
  options?: StoredStoreOptions<object>,
): StoredStore<object> {
  const actions = typeof actionsOrOptions === 'function' ? actionsOrOptions : undefined
  const given = (typeof actionsOrOptions === 'function' ? options : actionsOrOptions) ?? {}
  const who = `createStoredStore("${key}")`
  const version = given.version ?? 0
  // Every field that is no function by default; as JSON keeps it, so a field set to undefined is one removed.
  const kept = (state: object): JsonValue | undefined => asJson(given.partialize ? given.partialize(state) : state)
  // `$version` is the store's own field, never the state's (a value an earlier versioned build kept carries one).
  const unversioned = (value: JsonValue | undefined): Record<string, unknown> => (isObject(value) ? withoutVersion(value) : {})
  const shape: Shape<object> = {
    // What is kept over the state as it is: its kept fields at their first values first (a field gone from what
    // is kept goes back to its first value), the fields it does not keep (actions, what partialize leaves out) as
    // they are.
    from: (value, current, first) => ({ ...current, ...unversioned(kept(first)), ...unversioned(value) }),
    keep: (state) => {
      const value = kept(state)
      return version && isObject(value) ? { ...value, [VERSION_FIELD]: version } : value
    },
  }
  return storedStore(key, initializerOf<object>(initial, actions), given, shape, who)
}

/** A stored store: zustand's vanilla store, whose every change is sent to the server as data, a JSON Merge Patch
 * (RFC 7396): the difference between what it kept before the change and after, an updater run once, here. What it
 * shows is the server's value (`base`, at `revision`) with what it changed and has not had answered merged on top
 * (`local`): pure, it cannot throw. The server merges a patch into what is kept and answers the merged value, which
 * becomes the base; a patch whose answer was lost is sent again as it is, and gives the same value. Nothing here
 * waits on a clock: a read is asked by a component showing the store, an announcement, a reconnect or a change; a
 * send by a change, and after a failure by the next of those. On a server before 0.1.16 (it answers storage.patch
 * not-available) and in an app before 0.1.16 (its host.info says so: it would end the code for a call it does not
 * know), the store keeps as `useStored` did before: it reads, then writes the whole value. */
function storedStore<State extends object>(key: string, initializer: StoreInitializer<State>, options: StoredStoreOptions<State>, shape: Shape<State>, who: string): StoredStore<State> {
  const version = options.version ?? 0
  let raw: StateStore<State>['setState'] = () => undefined
  let first: State
  let base: JsonValue | undefined
  let revision = 0
  /** A read, or an answer, told what the server holds. */
  let known = false
  /** A first read answered, or failed and said so: what `useHydrated` follows. */
  let answered = false
  /** What it shows of what is kept: the base with its own changes, not yet answered, on top. */
  let local: JsonValue | undefined
  /** The next send writes the whole value (a `replace`, or a migration) rather than a patch. */
  let whole = false
  /** A migration threw: nothing is written over what is kept. */
  let blocked = false
  /** Its value was set to nothing (useStored set to undefined): the key is deleted, even before a read answered. */
  let removing = false
  let sending = false
  let failed = false
  /** A change was made while a send was on its way: if that send fails, the change is the next one, and goes then. */
  let changedWhileSending = false
  /** A send whose answer never came: made again as it is, with its id, before anything newer of the key. */
  let unanswered: Send | null = null
  const sender = newSender()
  let sequence = 0
  const said = { read: false, write: false }
  let reading: Promise<void> | null = null
  let again = false
  /** The newest revision an announcement named; one heard while a send is on its way waits for its answer. */
  let asked = 0
  let heardWhileSending = 0
  const starting = new Set<(state: State) => void>()
  const finishing = new Set<(state: State) => void>()
  /** The server has every change it made, as its last answer said (an app of 0.1.18 answers `confirmed: false` from
   * its copy on the device while changes wait there); and each change of that word, numbered. */
  let confirmed = true
  let confirmTurn = 0
  const confirming = new Set<(state: State) => void>()
  /** Takes an answer's word on whether the server has its changes, its watchers told at once; answers what to call
   * once the answer shows: the onConfirm listeners, when it confirmed what was not, and nothing has changed it since. */
  const confirmedBy = (answer: Answered | undefined): (() => void) => {
    const now = answer?.confirmed !== false
    if (now === confirmed) return () => undefined
    confirmed = now
    const turn = ++confirmTurn
    for (const watcher of [...(confirmWatchers.get(vanilla) ?? [])]) watcher()
    return () => {
      if (now && turn === confirmTurn) for (const listener of [...confirming]) listener(vanilla.getState())
    }
  }
  const show = (value: JsonValue | undefined) => {
    local = value
    raw(shape.from(value, vanilla.getState(), first), true)
  }
  const set: StateStore<State>['setState'] = (partial, replace) => {
    // The updater runs once, here; one that throws changes nothing. What shows is what is kept: a field set to
    // undefined is removed, as one set to null is, and shows what a read of it shows.
    const after = applied(vanilla.getState(), partial, replace)
    local = shape.keep(after)
    removing = local === undefined
    raw(first === undefined ? after : shape.from(local, after, first), true)
    whole ||= replace === true
    failed = false
    changedWhileSending ||= sending
    flush()
  }
  const vanilla = createVanilla<State>((rawSet, get, api) => {
    raw = rawSet as StateStore<State>['setState']
    first = initializer(set, get, { ...api, setState: set } as StateStore<State>)
    return first
  })
  vanilla.setState = set as VanillaStore<State>['setState']
  if (version && !isObject(shape.keep(first!))) {
    throw new Error(`${who}: a version is noted in what is kept, as its field "$version", so partialize must answer an object: answer an object of the fields to keep, or leave version out.`)
  }
  local = shape.keep(first!)
  /** What it holds as the server's, or its first state while nothing is known or kept: what a change is the
   * difference from, so a field the person never changed is never sent over one kept elsewhere. */
  const from = (): JsonValue | undefined => (known && base !== undefined ? base : shape.keep(first))
  /** What it holds as kept: the server's once known (undefined: nothing is kept), else its first state. Showing
   * nothing of what is kept is a removal only when this holds something. */
  const held = (): JsonValue | undefined => (known ? base : shape.keep(first))
  /** A value of an older shape made the new one, once; null when the migration threw (nothing is written then). */
  const migrated = async (value: JsonValue | undefined): Promise<{ value: JsonValue | undefined } | null> => {
    const noted = notedIn(value)
    if (!version || value === undefined || noted >= version || !options.migrate) return { value }
    try {
      const plain = isObject(value) ? withoutVersion(value) : value
      const shaped = (await options.migrate(plain, noted)) as JsonValue
      // A migration is kept as a whole value, so every app finds it done.
      whole = true
      return { value: isObject(shaped) ? { ...shaped, [VERSION_FIELD]: version } : shaped }
    } catch (error) {
      says(who, `its migrate threw on a version ${noted} value (it shows its first state, and what is kept stays as it was)`, error)
      blocked = true
      return null
    }
  }
  /** What the server holds now, at `at`, becomes the base, and its own changes not yet answered go on top of it:
   * since what was sent when a send answered, else since the base it had. One older than the base tells nothing
   * new. */
  const take = async (value: JsonValue | undefined, at: number, sent?: { value: JsonValue | undefined }): Promise<void> => {
    if (known && at < revision) return older(sent)
    const shaped = await migrated(value)
    if (!shaped) return
    if (known && at < revision) return older(sent)
    // Its own changes are read after a migration's wait: one made meanwhile is among them.
    const since = sent ? sent.value : from()
    const removal = removing || (sent ? sent.value : held()) !== undefined
    base = shaped.value
    revision = at
    known = true
    failed = false
    show(over(since, removal))
    flush()
  }
  /** The answer to its own send, older than what it holds (a read that answered later): the change it sent is in what
   * it holds, or was written over after it, so only its changes made since are shown on top, never that one again. */
  const older = (sent?: { value: JsonValue | undefined }): void => {
    if (sent) show(over(sent.value, removing || sent.value !== undefined))
    flush()
  }
  /** What shows over the base: its own changes since `since` merged on top; nothing when it removed what was held. A
   * whole value it changed stays as it is (a merge would drop a field it holds as null). */
  const over = (since: JsonValue | undefined, removal: boolean): JsonValue | undefined => {
    if (local === undefined) return removal ? undefined : base
    const mine = diffPatch(since, local)
    return mine === undefined ? base : shape.whole ? local : mergePatch(base, mine)
  }
  /** What a change sends as a patch: its difference from what is held, undefined when there is none. A versioned
   * value's names its version, so a key first kept by a patch is never taken as version 0, and never one lower
   * than what is kept notes: an older build of the extension leaves a newer shape's version as it is. */
  const patchOf = (value: JsonValue): JsonValue | undefined => {
    const change = diffPatch(from(), value)
    if (!version || !isObject(change)) return change
    const fields = withoutVersion(change)
    if (Object.keys(fields).length === 0) return undefined
    return notedIn(from()) > version ? fields : { ...fields, [VERSION_FIELD]: version }
  }
  /** A whole value to write: with no version lower than what is kept notes, which it keeps (on a server before
   * 0.1.16 too, which carries none). */
  const wholeOf = (value: JsonValue): JsonValue => (version && isObject(value) && notedIn(from()) > version ? { ...value, [VERSION_FIELD]: notedIn(from()) } : value)
  /** Whether it changed anything it has not had answered. */
  const changed = (): boolean => {
    if (unanswered) return true
    const value = local
    return value === undefined ? removing || held() !== undefined : whole || patchOf(value) !== undefined
  }
  /** Sends what it changed and has not had answered, one send at a time: a send whose answer never came first, as it
   * was. */
  const flush = (): void => {
    if (sending || blocked || failed || !changed()) return
    void listen().then((speaks) => {
      if (sending || blocked || failed) return
      const next = unanswered ?? made(speaks)
      if (next) send(next)
    })
  }
  /** The next send of what it changed: a patch, or the whole value on a replace, a migration or a server before 0.1.16;
   * the key deleted when nothing of it is kept (useStored set to undefined). None while a read must answer first. */
  const made = (speaks: boolean): Send | null => {
    if (!changed()) return null
    const value = local
    const removes = value === undefined
    const patches = speaks && serverPatches()
    // A versioned store sends nothing before a read answered: what is kept may be of an older shape, which the read
    // migrates first; an older server takes only whole values, after a read.
    if (!known && (version || !patches)) {
      void read(false)
      return null
    }
    const writesWhole = whole || !patches || shape.whole === true
    whole = false
    // The write's id goes after each call's own arguments, where a server before 0.1.18 reads nothing.
    const id = { sender, sequence: ++sequence }
    const [call, args]: [Send['call'], unknown[]] = removes
      ? ['storage.delete', [key, undefined, undefined, id]]
      : writesWhole
        ? ['storage.set', [key, wholeOf(value), undefined, id]]
        : ['storage.patch', [key, patchOf(value) ?? {}, undefined, id]]
    return { call, args, value, removes, writesWhole, patches, speaks, at: revision }
  }
  const send = (unit: Send): void => {
    sending = true
    unit.at = revision
    void callHost(unit.call, [...unit.args]).then(
      (answer) => landed(unit, answer as Answered | undefined),
      (error: unknown) => notAnswered(unit, error),
    )
  }
  const landed = (unit: Send, kept: Answered | undefined): void => {
    sending = false
    changedWhileSending = false
    unanswered = null
    said.write = false
    removing &&= !unit.removes
    const [value, at] = answerOf(unit, kept)
    const told = confirmedBy(kept)
    void take(value, at, { value: unit.value }).then(() => {
      told()
      for (const other of stores.get(key) ?? []) if (other !== announced && other.host === hostNow()) other.heard(revisionIn(kept) || undefined)
      // An announcement that came while it was sent: read only when it names a newer write than its own.
      const waited = heardWhileSending
      heardWhileSending = 0
      if (waited > revision) void read(true)
    })
  }
  /** What an answer says is kept, at which revision. A write the server applied before (sent again, API 0.1.18) answers
   * the key as it is now: with nothing kept, a delete made elsewhere, unless something newer was taken while it was sent (then
   * what it holds stays). A delete answers nothing: it is no older than what was held, and its announcement names its
   * order. */
  const answerOf = (unit: Send, kept: Answered | undefined): [JsonValue | undefined, number] => {
    // In an app before 0.1.16 a revision orders nothing: it reads at none, so a write's own would hide every read.
    const at = unit.speaks ? revisionIn(kept) : 0
    if (kept?.repeated === true) return [kept.value, at || (revision === unit.at ? revision : 0)]
    if (unit.removes) return [undefined, revision]
    return [unit.writesWhole ? unit.value : kept?.value, at]
  }
  const notAnswered = (unit: Send, error: unknown): void => {
    sending = false
    // A send sent again and refused this time was never applied either.
    unanswered = refused(error) ? null : unit
    if (!unanswered) {
      // Never applied: what it changed is sent again from what shows, a whole value as a whole one.
      whole ||= unit.writesWhole && unit.patches
      if (!unit.writesWhole && notAvailable(error)) {
        notPatching()
        return flush()
      }
    }
    if (!said.write) says(who, 'it could not be kept (it shows what was set, and sends it again with the next change, show, announcement or reconnect)', error)
    said.write = true
    // A change made while it was on its way is that next change: it goes now, once (failing again, it waits).
    if (changedWhileSending) {
      changedWhileSending = false
      return flush()
    }
    failed = true
  }
  /** Reads what is kept. A read on its way is the read, unless `after` asks for one that starts now: then one more
   * follows it, for every such ask meanwhile together. A read that fails holds nothing, says so once, and is read
   * again on the next show, announcement, reconnect or change. */
  const read = (after: boolean): Promise<void> => {
    if (reading) {
      again ||= after
      return reading
    }
    for (const listener of starting) listener(vanilla.getState())
    const since = revision
    const prompted = asked
    reading = (async () => {
      try {
        const answer = await readKept(key)
        // Nothing kept is a delete made elsewhere: at the announcement's order when one told it, else no older than
        // what it held (a missing key has no revision), unless something newer was taken while it was read.
        const at = revisionIn(answer) || (prompted > since ? prompted : answer.value === undefined && revision === since ? revision : 0)
        const told = confirmedBy(answer)
        await take(answer.value, at)
        told()
        said.read = false
      } catch (error) {
        if (!said.read) says(who, 'it could not be read (it shows its state as it is, and reads again when it is next shown, told of a change, or changed)', error)
        said.read = true
      }
      answered = true
      for (const listener of finishing) listener(vanilla.getState())
    })().finally(() => {
      reading = null
      if (again) {
        again = false
        void read(false)
      }
    })
    return reading
  }
  const announced: Announced = {
    host: hostNow(),
    heard(at) {
      if (at !== undefined && at <= revision) return
      if (at !== undefined) asked = Math.max(asked, at)
      if (sending && at !== undefined) {
        heardWhileSending = Math.max(heardWhileSending, at)
        return
      }
      failed = false
      void read(true)
    },
  }
  const set_ = [...(stores.get(key) ?? [])].filter((other) => other.host === announced.host)
  stores.set(key, new Set([...set_, announced]))
  const store = vanilla as unknown as StoredStore<State>
  Object.defineProperty(store, 'key', { value: key, enumerable: true })
  Object.defineProperty(store, 'persist', {
    value: Object.freeze({
      rehydrate: () => read(true),
      hasHydrated: () => answered,
      onHydrate: (listener: (state: State) => void) => {
        starting.add(listener)
        return () => void starting.delete(listener)
      },
      onFinishHydration: (listener: (state: State) => void) => {
        finishing.add(listener)
        return () => void finishing.delete(listener)
      },
      hasConfirmed: () => confirmed,
      onConfirm: (listener: (state: State) => void) => {
        confirming.add(listener)
        return () => void confirming.delete(listener)
      },
    }),
  })
  return store
}

/** What is kept under `key`, with its revision: `storage.read` where the app and the server speak 0.1.16, else
 * `storage.get` at no revision. */
async function readKept(key: string): Promise<Answered> {
  if ((await listen()) && serverPatches()) {
    try {
      return ((await callHost('storage.read', [key])) ?? {}) as Answered
    } catch (error) {
      if (!notAvailable(error)) throw error
      notPatching()
    }
  }
  return { value: (await callHost('storage.get', [key])) as JsonValue | undefined, revision: 0 }
}

/** The stores `useStored` keeps, one for each key in this bundle and host: two components of one key agree at once.
 * `value` is undefined while nothing is kept (each component then shows its own initial value). */
const valueStores = new Map<string, StoredStore<{ value: JsonValue | undefined }>>()
let valuesOf: unknown = null

/** The stored store of one key's value, made when first asked for. A new host (a test's next mock host) starts them
 * afresh. */
export function valueStore(key: string): StoredStore<{ value: JsonValue | undefined }> {
  if (valuesOf !== hostNow()) {
    valueStores.clear()
    valuesOf = hostNow()
  }
  const made = valueStores.get(key)
  if (made) return made
  const shape: Shape<{ value: JsonValue | undefined }> = { from: (kept) => ({ value: kept }), keep: (state) => asJson(state.value), whole: true }
  const store = storedStore<{ value: JsonValue | undefined }>(key, () => ({ value: undefined }), {}, shape, `useStored("${key}")`)
  valueStores.set(key, store)
  return store
}

/** Whether `store` keeps what it holds (a stored store). */
const isStored = (store: StateStore<unknown>): store is StoredStore<unknown> => typeof (store as Partial<StoredStore<unknown>>).persist?.rehydrate === 'function'

/**
 * A store's state, or the part of it a selector picks, kept current: the
 * component renders again when that part changes (`Object.is`, or the
 * equality given; `shallow` for a picked object or list). A stored store is
 * read when a component first shows it, and again whenever another component
 * mounts it, so one shown later reads what is kept now.
 * @param store - A store from `createStore` or `createStoredStore`.
 * @param selector - Picks the part the component shows; the whole state by default.
 * @param equality - When two picks are the same; `Object.is` by default.
 * @example
 * ```tsx
 * import { Text, createStoredStore, shallow, useStore } from 'songstress/ui'
 *
 * const prefs = createStoredStore('prefs', { pet: 'prince', size: 'medium' })
 *
 * export function Pet() {
 *   const { pet, size } = useStore(prefs, (state) => ({ pet: state.pet, size: state.size }), shallow)
 *   return <Text>{`${pet}, ${size}`}</Text>
 * }
 * ```
 */
export function useStore<State>(store: StateStore<State>): State
export function useStore<State, Picked>(store: StateStore<State>, selector: (state: State) => Picked, equality?: (a: Picked, b: Picked) => boolean): Picked
export function useStore<State, Picked>(store: StateStore<State>, selector?: (state: State) => Picked, equality: (a: Picked, b: Picked) => boolean = Object.is): Picked {
  const pick = selector ?? ((state: State) => state as unknown as Picked)
  const [, render] = preact.useReducer((count: number) => count + 1, 0)
  const picked = pick(store.getState())
  const latest = preact.useRef({ pick, equality, picked })
  latest.current = { pick, equality, picked }
  preact.useEffect(() => {
    const changed = () => {
      const { pick: now, equality: same, picked: shown } = latest.current
      if (!same(shown, now(store.getState()))) render(undefined as never)
    }
    const stop = store.subscribe(changed)
    // A change between the render and this effect.
    changed()
    if (isStored(store as StateStore<unknown>)) void (store as unknown as StoredStore<State>).persist.rehydrate()
    return stop
  }, [store])
  return picked
}

/**
 * Whether a stored store's first read has answered: false while it shows its
 * first state, true once it shows what is kept (or the read failed, and said
 * so in the log).
 * @param store - A store from `createStoredStore`.
 * @example
 * ```tsx
 * import { Skeleton, Text, createStoredStore, useHydrated, useStore } from 'songstress/ui'
 *
 * const prefs = createStoredStore('prefs', { pet: 'prince' })
 *
 * export function Pet() {
 *   const pet = useStore(prefs, (state) => state.pet)
 *   if (!useHydrated(prefs)) return <Skeleton />
 *   return <Text>{pet}</Text>
 * }
 * ```
 */
export function useHydrated(store: StoredStore<unknown>): boolean {
  // Another store (useStored's key changed) starts from its own word, before its effect runs.
  const [seen, setSeen] = preact.useState(() => ({ store, hydrated: store.persist.hasHydrated() }))
  preact.useEffect(() => {
    setSeen({ store, hydrated: store.persist.hasHydrated() })
    return store.persist.onFinishHydration(() => setSeen({ store, hydrated: true }))
  }, [store])
  return seen.store === store ? seen.hydrated : store.persist.hasHydrated()
}

/**
 * Whether the server has every change made on this device to what a stored
 * store shows (API 0.1.18): false while the app answers it from its copy on
 * the device, its changes waiting there because the app cannot reach the
 * server, and true once the server's answer shows. The component renders
 * again when it changes. True in an app before 0.1.18, which keeps no copy.
 * @param store - A store from `createStoredStore`.
 * @example
 * ```tsx
 * import { Text, createStoredStore, useConfirmed, useStore } from 'songstress/ui'
 *
 * const prefs = createStoredStore('prefs', { pet: 'prince' })
 *
 * export function Pet() {
 *   const pet = useStore(prefs, (state) => state.pet)
 *   const confirmed = useConfirmed(prefs)
 *   return <Text>{confirmed ? pet : `${pet} (saved on this device)`}</Text>
 * }
 * ```
 */
export function useConfirmed(store: StoredStore<unknown>): boolean {
  // Another store (a component given another) starts from its own word, before its effect runs.
  const [seen, setSeen] = preact.useState(() => ({ store, confirmed: store.persist.hasConfirmed() }))
  preact.useEffect(() => {
    const look = () => {
      const confirmed = store.persist.hasConfirmed()
      setSeen((was) => (was.store === store && was.confirmed === confirmed ? was : { store, confirmed }))
    }
    // A change between the render and this effect.
    look()
    return watchConfirmed(store, look)
  }, [store])
  return seen.store === store ? seen.confirmed : store.persist.hasConfirmed()
}

/**
 * Whether two values are the same at their first level: the same entries of
 * an object, a list, a Map or a Set (zustand's `shallow`). `useStore`'s
 * equality for a selector that picks an object or a list.
 * @param a - One value.
 * @param b - The other.
 * @example
 * ```ts
 * import { shallow } from 'songstress/ui'
 *
 * shallow({ pet: 'reyna' }, { pet: 'reyna' }) // true
 * ```
 */
export function shallow<Value>(a: Value, b: Value): boolean {
  return shallowEqual(a, b)
}
