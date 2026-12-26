// What the mock host calls as Songstress calls it, beyond hooks and commands:
// a page, a panel or a status item rendered and read as every app reads it
// (songstress/ui), a job's run, and a request to a route, each answer
// crossing as the JSON it would become.

import type {
  Awaitable,
  ClientInfo,
  CommandContext,
  JobHandler,
  JsonValue,
  MenuLocation,
  OverlayContext,
  PanelContext,
  PermissionName,
  Playlist,
  RenderContext,
  RouteHandler,
  RouteRequest,
  RouteResponse,
  Side,
  StatusContext,
} from '../api/index'
import { SongstressError } from '../api/common'
import { UI_VERSION } from '../ui/caps'
import { readOverlay, readPanel, readScreen, readStatus } from '../ui/tree'
import type { DrawnPanel, DrawnScreen, DrawnStatus, TreeRead } from '../ui/types'
import type { Hold } from './required'

/** The member a call is made for when the test names none. */
export const MEMBER = 'member'

/** The app a renderer, or a command a person ran, is told of when the test
 * names none: the web, drawing the whole vocabulary, running client code,
 * opening views, and drawing a target of the server entry's again once a
 * command run from it ends (API 0.1.17). */
const CLIENT: ClientInfo = { platform: 'web', ui: UI_VERSION, capabilities: { clientCode: true, views: true, redraws: true } }

/** The app a mounted target stands in: the web, drawing the whole
 * vocabulary, running client code, opening views, drawing canvases, and
 * drawing a target of the server entry's again once a command run from it
 * ends. A test stands in an older app with a `client` of its own. */
export const MOUNTING_CLIENT: ClientInfo = { platform: 'web', ui: UI_VERSION, capabilities: { clientCode: true, views: true, canvas: true, redraws: true } }

/** What a command is told of the app it was run from: a person's run (any
 * `source` but `code`), the app a target that led to it is held in (`app`),
 * else the web; code's run, none. */
export function ranIn(app: ClientInfo | undefined, source: string | undefined): { client?: ClientInfo } {
  return source === 'code' ? {} : { client: app ?? CLIENT }
}

/** A value as it would arrive after crossing to Songstress: JSON, and a copy. */
export function crossed(value: unknown): unknown {
  const text = JSON.stringify(value)
  if (text === undefined) throw new SongstressError('invalid', 'Only JSON crosses to Songstress, and this value is not JSON.')
  return JSON.parse(text)
}

/** What `render` answers for each kind: what Songstress draws of the
 * renderer's answer, read as every app reads it (`songstress/ui`). */
export interface Rendered {
  /** The page as an app draws it, or why it draws none. */
  page: TreeRead<DrawnScreen>
  /** The panel as an app draws it (`tree` null: left out), or why it draws none. */
  panel: TreeRead<DrawnPanel | null>
  /** The status item as the player shows it; null when it says nothing now. */
  status: DrawnStatus | null
  /** The overlay as an app draws it (`tree` null: nothing to show now), or why it draws none. */
  overlay: TreeRead<DrawnPanel | null>
}

/** What a mounted target's `drawn` is for each kind, the same shape for every kind (API 0.1.18): what an app draws,
 * the thing itself, or null when it draws none (`Rendered` says why). */
export interface Drawn {
  /** The screen. */
  page: DrawnScreen | null
  /** The panel; null too when it is left out. */
  panel: DrawnPanel | null
  /** The status item; null when it says nothing now. */
  status: DrawnStatus | null
  /** The overlay; null too when it has nothing to show now. */
  overlay: DrawnPanel | null
}

/** What each kind's renderer is told. */
export interface RenderContexts {
  /** A page's renderer. */
  page: RenderContext
  /** A panel's renderer. */
  panel: PanelContext
  /** A status item's renderer. */
  status: StatusContext
  /** An overlay's renderer. */
  overlay: OverlayContext
}

/** One progress a run reported, as `run.progress` was called. */
export interface MockProgress {
  /** How much was done. */
  readonly done: number
  /** How much there is, when the run said. */
  readonly total?: number
  /** Its few words for Activity, when it gave them. */
  readonly note?: string
}

/** One run of a job, as `runJob` saw it. */
export interface MockJobRun {
  /** The run's id. */
  readonly runId: string
  /** Each `run.progress` call, in order. */
  readonly progress: readonly MockProgress[]
  /** Present when the run called `run.again`: Songstress would run the job
   * again after `after` (at once when it is absent). The last call counts. */
  readonly again?: { readonly after?: string }
}

/** A run and what it was asked: its job, its input, and the member it is for. */
export interface AskedRun {
  readonly job: string
  readonly runId: string
  readonly input?: JsonValue
  readonly userId?: string
}

/** The runs that wait or run, as the mock's `jobs.start` looks at them. */
export interface OpenRuns {
  /** The first run of `job` that waits, of those with the input and the member named; none when none does. */
  waits(job: string, named: { input?: JsonValue; userId?: string }): AskedRun | undefined
  /** The run runs now, whether it waited or not; the answer ends it. */
  runs(run: AskedRun): () => void
  /** The extension is switched off: every run still waiting ends, as the server skips it (job_runs.go,
   * startQueued), and none holds its job's place. */
  drop(): void
}

/** A run of a job, as a test starts it. */
export interface MockJobStart {
  /** Its input, as `jobs.start` would be given it. */
  input?: unknown
  /** The member it is for. */
  userId?: string
}

/** A route's answer as Songstress sends it on: its status, and its body as JSON. */
export interface MockRouteAnswer {
  /** The status: 200 when the handler left it out. */
  readonly status: number
  /** The body, as the JSON it becomes; absent when the handler gave none. */
  readonly body?: JsonValue
}

/** What the manifest declares of one kind by id: what Songstress would ever call. Undefined when no manifest's
 * `contributes` was given; it throws for an id the manifest does not declare. */
export type Declared = (
  kind: 'pages' | 'panels' | 'status' | 'overlays' | 'jobs' | 'routes' | 'sidebar',
  id: string,
) => { readonly method?: string; readonly size?: { width: number; height: number } } | undefined

export type One = (member: string, id: string) => unknown

/** The member each kind's renderer is registered with. */
export const RENDERERS = { page: 'ui.pages.register', panel: 'ui.panels.register', status: 'ui.status.register', overlay: 'ui.overlays.register' } as const
/** Where the manifest declares each kind. */
export const DECLARED = { page: 'pages', panel: 'panels', status: 'status', overlay: 'overlays' } as const
/** Each kind's reader, as every app reads a target of that kind. */
export const READERS: { [Kind in keyof Rendered]: (answer: unknown) => Rendered[Kind] } = {
  page: readScreen,
  panel: readPanel,
  status: readStatus,
  overlay: readOverlay,
}

/** An overlay's box when the manifest gives none: the smallest square every overlay can be. */
const OVERLAY_SIZE = { width: 160, height: 160 }

/** A route's status as Songstress passes it on: 200 to 299, or 400 to 599. */
const passesOn = (status: number) => Number.isInteger(status) && ((status >= 200 && status <= 299) || (status >= 400 && status <= 599))

/** What `run.progress` was called with, as it is kept. */
const progressOf = (done: number, total?: number, note?: string): MockProgress => ({
  done,
  ...(total === undefined ? {} : { total }),
  ...(note === undefined ? {} : { note }),
})

/** What a test gave, its parts set to undefined left out: those keep their defaults. */
const given = <Value extends object>(value: Value): Partial<Value> =>
  Object.fromEntries(Object.entries(value).filter(([, part]) => part !== undefined)) as Partial<Value>

/** What a renderer of each kind is told when the test says nothing more. */
export function contextOf<Kind extends keyof Rendered>(
  kind: Kind,
  client: ClientInfo,
  context: Partial<RenderContexts[Kind]> = {},
  size: { width: number; height: number } = OVERLAY_SIZE,
): RenderContexts[Kind] {
  const own = kind === 'page' ? { params: {} } : kind === 'overlay' ? { size: { width: size.width, height: size.height } } : {}
  return { userId: MEMBER, client, ...own, ...given(context) } as RenderContexts[Kind]
}

/** What the mock host knows of what a renderer, or a menu's command, may be told (testdata/data/contexts.json and
 * menu-picks.json). */
export interface Telling {
  /** Whether code that runs for `userId` holds `permission`: the manifest asks for it (with no manifest, for
   * everything), the admin granted it, and they said yes to one of the six a member grants. */
  holds(permission: PermissionName, userId: string): boolean
  /** Whether what `userId` plays may be told: their yes to `listening.read`, and no private listening. */
  playing(userId: string): boolean
  /** Set when what runs a menu's command, the app (`client`) or the server, is of an API before 0.1.18: it names no
   * `kind`, and such an app hands over a playlist by its id alone. */
  olderMenus?: Side
}

/** A playlist as it may be told to code that runs for `userId`: whole when it is public or, with their yes to
 * `listening.playlists`, when it is theirs or one of the server's shared ones, which nobody owns; its id alone
 * otherwise. One a test says neither of, its owner nor whether it is public, is taken for a public one. */
function playlistTold(playlist: Partial<Playlist>, userId: string, telling: Telling): Partial<Playlist> {
  const { ownerId, public: open = ownerId === undefined } = playlist
  const theirs = (ownerId === undefined || ownerId === userId) && telling.holds('listening.playlists', userId)
  return telling.holds('library.read', userId) && (open || theirs) ? playlist : { id: playlist.id }
}

/** What each menu is opened on; a search result's is what the test says with `kind`. */
const OPENED_ON: Partial<Record<MenuLocation, CommandContext['kind']>> = {
  'song/context': 'song',
  'queue/item': 'song',
  'player/actions': 'song',
  'album/context': 'album',
  'artist/context': 'artist',
  'playlist/context': 'playlist',
}

/** What a menu hands its command, once the test names the menu (`location`): the thing it was opened on, whole when
 * the extension may read it and by its id alone otherwise, with the context's `kind` (testdata/data/menu-picks.json).
 * Any other run is handed what the test gave. */
export function pickOf(input: unknown, context: CommandContext, telling: Telling): { input: unknown; context: CommandContext } {
  const kind = context.kind ?? (context.location && OPENED_ON[context.location])
  if (context.source !== 'menu' || kind === undefined) return { input, context }
  const told: CommandContext = { ...context, kind }
  if (telling.olderMenus) delete told.kind
  if (typeof input !== 'object' || input === null) return { input, context: told }
  return { input: handedOver(kind, input, context.userId, telling), context: told }
}

function handedOver(kind: CommandContext['kind'], thing: { id?: unknown }, userId: string, telling: Telling): unknown {
  if (kind === 'playlist' && telling.olderMenus !== 'client') return playlistTold(thing as Partial<Playlist>, userId, telling)
  return kind !== 'playlist' && telling.holds('library.read', userId) ? thing : { id: thing.id }
}

/** The context as a renderer is told it: the song playing, in a status item's, an overlay's and a now-playing
 * panel's, only with `listening.read`, the member's yes and no private listening; a page panel's album or artist
 * only with `library.read`, and its playlist's id alone where it may not be read (testdata/data/contexts.json). */
export function toldOf<Kind extends keyof Rendered>(kind: Kind, context: RenderContexts[Kind], location: unknown, telling: Telling): RenderContexts[Kind] {
  const out: Record<string, unknown> = { ...context }
  const userId = String(out.userId)
  const playingHere = kind === 'status' || kind === 'overlay' || (kind === 'panel' && (location === undefined || location === 'now-playing'))
  if (playingHere && !(telling.holds('listening.read', userId) && telling.playing(userId))) delete out.song
  if (kind === 'panel' && !telling.holds('library.read', userId)) {
    delete out.album
    delete out.artist
  }
  if (kind === 'panel' && out.playlist) out.playlist = playlistTold(out.playlist, userId, telling)
  return out as unknown as RenderContexts[Kind]
}

/** A declared surface's parts a mount and a render read. */
export type DeclaredItem = { render?: string; size?: { width: number; height: number }; location?: string } | undefined

/** The three, over what the entry registered (`one`) and what the manifest declares, each held while a required
 * setting is empty. */
export function createWork(one: One, declared: Declared, telling: Telling, hold: Hold, open?: OpenRuns) {
  let runs = 0
  return {
    async render<Kind extends keyof Rendered>(kind: Kind, id: string, context: Partial<RenderContexts[Kind]> = {}): Promise<Rendered[Kind]> {
      const item = declared(DECLARED[kind], id) as DeclaredItem
      const renderer = one(RENDERERS[kind], id) as (context: RenderContexts[Kind]) => Awaitable<unknown>
      hold(`the ${kind} "${id}"`, context.userId ?? MEMBER)
      const told = toldOf(kind, contextOf(kind, CLIENT, context, item?.size), item?.location, telling)
      // An answer of nothing is null, as a mount reads it (mounted.ts).
      return READERS[kind](crossed((await renderer(told)) ?? null))
    },

    async runJob(id: string, start: MockJobStart = {}): Promise<MockJobRun> {
      declared('jobs', id)
      const handler = one('jobs.register', id) as JobHandler
      const named = given({ input: start.input === undefined ? undefined : (crossed(start.input) as JsonValue), userId: start.userId })
      // The first run jobs.start queued that is what the test names is the one that runs; with none, one of its own.
      const waiting = open?.waits(id, named)
      hold(`the job "${id}"`, (waiting ?? named).userId)
      const asked: AskedRun = waiting ?? { job: id, runId: `run-${++runs}`, ...named }
      const run: { runId: string; progress: MockProgress[]; again?: { after?: string } } = { runId: asked.runId, progress: [] }
      const ended = open?.runs(asked)
      try {
        await handler({
          runId: asked.runId,
          ...(asked.input === undefined ? {} : { input: asked.input }),
          ...(asked.userId === undefined ? {} : { userId: asked.userId }),
          progress: (done, total, note) => run.progress.push(progressOf(done, total, note)),
          again: (after) => {
            run.again = after === undefined ? {} : { after }
          },
        })
      } finally {
        ended?.()
      }
      return run
    },

    async request(route: string, asked: Partial<RouteRequest> = {}): Promise<MockRouteAnswer> {
      const method = declared('routes', route)?.method
      if (asked.method && method && asked.method !== method) {
        throw new Error(`The route "${route}" is declared for ${method}, not ${asked.method}: Songstress answers 404.`)
      }
      const handler = one('routes.register', route) as RouteHandler
      hold(`the route "${route}"`, asked.userId ?? MEMBER)
      const request: RouteRequest = { method: (method ?? 'GET') as RouteRequest['method'], params: {}, query: {}, userId: MEMBER, ...given(asked) }
      if (request.body !== undefined) request.body = crossed(request.body) as JsonValue
      const answer = (await handler(request)) as RouteResponse | undefined
      if (!answer) throw new Error(`The route "${route}" answered nothing: Songstress answers 502 for this. Answer { status, body }.`)
      const status = answer.status ?? 200
      if (!passesOn(status)) {
        throw new Error(`The route "${route}" answered ${status}: Songstress passes on 200 to 299 and 400 to 599 only, and answers 502 for this.`)
      }
      return answer.body === undefined ? { status } : { status, body: crossed(answer.body) as JsonValue }
    },
  }
}
