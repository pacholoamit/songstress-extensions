// Where the SDK meets a host. This package holds no implementation of the
// API: `songstress` is an object of functions that each hand their call to
// whatever host is present, by the member's name ("hooks.onPlay",
// "providers.lyrics.register"). The host is one object with one function,
// found under a well-known symbol on the global object. A sandbox's own
// runtime puts it there before an entry's code runs, and so does a test's
// mock. With none, every call throws "no host".
//
// The tables below are the API's members, each with the permission its call
// needs. They are checked against the API's types when this file compiles, so
// a member cannot be added to one and forgotten in the other.

import type { ClientApi, ServerApi, SharedApi, ViewApi } from './api/api'
import { SongstressError } from './api/common'
import { HOOK_PERMISSIONS } from './manifest/rules/permissions'
import type { PermissionName } from './manifest/schema'
import { madeBy, uiRuntimes, type UiTarget } from './ui/protocol'

/** The permission a member's call needs; null when it needs none. */
export type Needs = PermissionName | null

/** An API's shape, with each function replaced by what calling it needs. */
type Members<Api> = {
  readonly [Name in keyof Api]-?: Api[Name] extends (...args: never[]) => unknown ? Needs : Members<Api[Name]>
}

/** What a host gives the SDK: the one function every call goes through. */
export interface HostBridge {
  call(member: string, args: readonly unknown[]): unknown
}

/** Where the host is looked for on the global object. */
export const HOST_KEY = Symbol.for('songstress.host')

function bridge(): HostBridge {
  const found = (globalThis as { [HOST_KEY]?: HostBridge })[HOST_KEY]
  if (found) return found
  const where = 'The extension API works only inside Songstress, or in a test that put a mock host in place.'
  throw new SongstressError('no-host', `songstress: no host. ${where}`)
}

const REGISTER = { register: null } as const
const PROVIDER = { register: 'providers' } as const

const SHARED: Members<SharedApi> = {
  hooks: { onPlay: HOOK_PERMISSIONS.server.onPlay, onFavorite: HOOK_PERMISSIONS.server.onFavorite },
  commands: { register: null },
  ui: { pages: REGISTER, panels: REGISTER, status: REGISTER, overlays: REGISTER },
  settings: { get: null, onChange: null },
  storage: {
    get: 'storage',
    read: 'storage',
    patch: 'storage',
    set: 'storage',
    delete: 'storage',
    keys: 'storage',
  },
  // The user's own network needs `network.local` instead: the address decides.
  net: { fetch: 'network' },
  // Where its own permissions stand (API 0.1.17): it tells nothing of another's.
  host: { info: null, permissions: null },
}

/** A notice, rendering again, and what code sets of its surfaces (status,
 * overlays, badges, context keys): no permission, under the host's caps. */
const UI_TOLD = {
  ...SHARED.ui,
  notify: null,
  refresh: null,
  status: { register: null, set: null },
  overlays: { register: null, show: null, hide: null },
  sidebar: { setBadge: null },
  context: { set: null },
} as const

/** The server's interface, which may also post to its client code. */
const SERVER_UI = { ...UI_TOLD, post: null } as const

/** Client code's, which may also post to its in-app views and open a page
 * (only right after a person pressed: the app holds it to that). */
const CLIENT_UI = { ...UI_TOLD, views: { post: null }, navigate: null } as const

/** The library's reads, on either side: answered by the server, in an app as
 * the member signed in. */
const LIBRARY_READS = {
  listSongs: 'library.read',
  listAlbums: 'library.read',
  listArtists: 'library.read',
  listGenres: 'library.read',
  listPlaylists: 'library.read',
  getLyrics: 'library.read',
} as const

/** One member's listening: their past under its own yes, the moment under listening.read. */
const LISTENING = { history: 'listening.history', top: 'listening.history', now: 'listening.read' } as const

/** The extension's files: on each side, its own shape (`ServerFiles`, `Files`). */
const STORAGE = { ...SHARED.storage, files: { list: 'storage', read: 'storage', write: 'storage', delete: 'storage' } } as const

const SERVER: Members<ServerApi> = {
  ...SHARED,
  storage: STORAGE,
  hooks: HOOK_PERMISSIONS.server,
  ui: SERVER_UI,
  // A request's digests are worked out by the server, at once: no permission.
  net: { ...SHARED.net, sha256: null, hmacSha256: null },
  secrets: { get: 'secrets', set: 'secrets', delete: 'secrets' },
  providers: {
    search: PROVIDER,
    lookup: PROVIDER,
    links: PROVIDER,
    lyrics: PROVIDER,
    metadata: PROVIDER,
    artwork: PROVIDER,
    artistInfo: PROVIDER,
    scrobble: PROVIDER,
    recommend: PROVIDER,
    play: PROVIDER,
    download: PROVIDER,
  },
  jobs: { register: 'jobs', start: 'jobs' },
  routes: { register: 'routes' },
  // The handlers keep the account's tokens: the permission that keeps them.
  signIn: { register: 'secrets' },
  library: {
    getSong: 'library.read',
    getAlbum: 'library.read',
    getArtist: 'library.read',
    getPlaylist: 'library.read',
    getAlbumSongs: 'library.read',
    getPlaylistSongs: 'library.read',
    search: 'library.read',
    ...LIBRARY_READS,
    // In one member's name, with their own yes: the member package's rules.
    setFavorite: 'library.write',
    setRating: 'library.write',
    createPlaylist: 'library.write',
    updatePlaylist: 'library.write',
    addToPlaylist: 'library.write',
    removeFromPlaylist: 'library.write',
    movePlaylistSong: 'library.write',
    deletePlaylist: 'library.write',
    acquire: 'library.acquire',
  },
  listening: LISTENING,
  users: { get: 'users.read', list: 'users.read' },
}

const CLIENT: Members<ClientApi> = {
  ...SHARED,
  // What changed elsewhere in the member's part (API 0.1.16), what a stored store listens to: a key's name and
  // an order, nothing of the value, so no permission (a refused listener would end the session).
  storage: { ...STORAGE, onChange: null },
  hooks: HOOK_PERMISSIONS.client,
  commands: { register: null, execute: null },
  ui: CLIENT_UI,
  player: {
    getState: 'listening.read',
    play: 'player.control',
    pause: 'player.control',
    next: 'player.control',
    previous: 'player.control',
    seek: 'player.control',
    setVolume: 'player.control',
    setShuffle: 'player.control',
    setRepeat: 'player.control',
    playSongs: 'player.control',
  },
  queue: { get: 'listening.read', add: 'player.control', remove: 'player.control', move: 'player.control', clear: 'player.control' },
  library: LIBRARY_READS,
  listening: LISTENING,
}

/** An in-app view's code: a few of the client's members. */
const VIEW: Members<ViewApi> = {
  commands: { execute: null },
  settings: { get: null },
  player: { getState: 'listening.read' },
  ui: { notify: null },
  host: { info: null },
}

type Table = { readonly [name: string]: Needs | Table }

const isTable = (entry: Needs | Table): entry is Table => typeof entry === 'object' && entry !== null


/** The members that register a renderer, and what each renders. */
const RENDERS: ReadonlyMap<string, UiTarget['kind']> = new Map([
  ['ui.pages.register', 'page'],
  ['ui.panels.register', 'panel'],
  ['ui.status.register', 'status'],
  ['ui.overlays.register', 'overlay'],
])

/** A session's `op`, when the app sent one. */
const opOf = (session: unknown): unknown => (session !== null && typeof session === 'object' ? (session as { op?: unknown }).op : undefined)

/** A session for the copy of the runtime that holds its mount: every other answers `gone` (a bundle holds one;
 * a test that resets its modules, two). */
async function dispatched(target: UiTarget, session: unknown): Promise<unknown> {
  let answer: unknown = null
  for (const ui of uiRuntimes()) {
    answer = await ui.dispatch(target, session)
    if (!(answer as { gone?: unknown } | null)?.gone) return answer
  }
  return answer
}

/**
 * A renderer as the host is handed it: a renderer that answers an element of
 * songstress/ui's components has it rendered by the component runtime (in
 * one pass, or mounted when the app sends a session as a second argument),
 * and the runtime answers a session that renders nothing anew (an event, a
 * tick, an unmount) without calling the renderer. Any other answer is the
 * renderer's own, as before.
 */
function presented(member: string, side: UiTarget['side'], args: unknown[]): unknown[] {
  const kind = RENDERS.get(member)
  const [id, render, ...rest] = args
  if (!kind || typeof render !== 'function') return args
  return [id, presentedRenderer({ kind, id: String(id), side }, render as (context: unknown) => unknown), ...rest]
}

/** A renderer of `target` as the host is handed it (see `presented`):
 * songstress/testing's `mount` renders a component through it too. */
export function presentedRenderer(target: UiTarget, render: (context: unknown) => unknown): (context: unknown, session?: unknown) => Promise<unknown> {
  return async (context: unknown, session?: unknown) => {
    const op = opOf(session)
    const asked = session !== undefined && session !== null
    if (asked && op !== 'mount' && op !== 'context') return dispatched(target, session)
    const answer: unknown = await render(context)
    // An element is rendered by the copy of the runtime that made it, never by another; one that carries none is
    // the newest copy's.
    const ui = madeBy(answer) ?? uiRuntimes().at(-1)
    if (ui?.isElement(answer)) return ui.present(target, answer, context, session)
    // A target that answers a hand-written tree holds no mount: one held from before is let go.
    if (asked) void dispatched(target, { mount: (session as { mount?: unknown }).mount, op: 'unmount' }).catch(() => undefined)
    return answer
  }
}

/** The API object a table describes: each member a function that hands its
 * call to the host. */
function build(table: Table, side: UiTarget['side'], path: readonly string[] = []): object {
  const members = Object.entries(table).map(([name, entry]) => {
    const member = [...path, name]
    const full = member.join('.')
    const call = (...args: unknown[]) => bridge().call(full, presented(full, side, args))
    return [name, isTable(entry) ? build(entry, side, member) : call]
  })
  return Object.freeze(Object.fromEntries(members))
}

/** A table's members by their full names: "storage.get" → "storage". */
function flatten(table: Table, path: readonly string[] = []): [string, Needs][] {
  return Object.entries(table).flatMap(([name, entry]) =>
    isTable(entry) ? flatten(entry, [...path, name]) : [[[...path, name].join('.'), entry] as [string, Needs]],
  )
}

const permissions = (table: Table): Readonly<Record<string, Needs>> => Object.freeze(Object.fromEntries(flatten(table)))

/** The API code that runs in either entry imports: `import { songstress } from 'songstress'`. */
export const sharedApi = build(SHARED, 'shared') as SharedApi
/** The server entry's API: `import { songstress } from 'songstress/server'`. */
export const serverApi = build(SERVER, 'server') as ServerApi
/** The client entry's API: `import { songstress } from 'songstress/client'`. */
export const clientApi = build(CLIENT, 'client') as ClientApi
/** An in-app view's code's API: `import { songstress } from 'songstress/view'`. */
export const viewApi = build(VIEW, 'client') as ViewApi

/** Every member of the API by its full name, with the permission its call
 * needs (null for none), for each entry, and for an in-app view's code
 * (`view`). A host checks grants from this table, and its tests prove each
 * member refuses without its grant. `net.fetch` is listed under `network`: a
 * request to a target on the user's own network needs `network.local`
 * instead. */
export const API_PERMISSIONS = Object.freeze({
  shared: permissions(SHARED),
  server: permissions(SERVER),
  client: permissions(CLIENT),
  view: permissions(VIEW),
})
