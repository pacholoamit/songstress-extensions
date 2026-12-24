// What the mock host calls as Songstress calls it, beyond hooks and commands:
// a page, a panel or a status item rendered and read as every app reads it
// (songstress/ui), a job's run, and a request to a route, each answer
// crossing as the JSON it would become.

import type {
  Awaitable,
  ClientInfo,
  JobHandler,
  JsonValue,
  OverlayContext,
  PanelContext,
  PermissionName,
  RenderContext,
  RouteHandler,
  RouteRequest,
  RouteResponse,
  StatusContext,
} from '../api/index'
import { SongstressError } from '../api/common'
import { UI_VERSION } from '../ui/caps'
import { readOverlay, readPanel, readScreen, readStatus } from '../ui/tree'
import type { DrawnPanel, DrawnScreen, DrawnStatus, TreeRead } from '../ui/types'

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

/** Each job's open run, as the server keeps it: one waiting or running at most (the mock's `jobs.start`). */
export interface OpenRuns {
  /** The run of `job` waiting to run, taken to run now; none when none waits. */
  take(job: string): { readonly runId: string; readonly input?: JsonValue; readonly userId?: string } | undefined
  /** `runId` runs `job`; the answer ends it. */
  running(job: string, runId: string): () => void
}

/** A run of a job, as a test starts it. */
export interface MockJobStart {
  /** What `jobs.start` would be given, as `run.input`. */
  input?: unknown
  /** The member who started it. Left out, nobody did: a run on the job's own schedule. */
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

/** What the mock host knows of what a renderer may be told (testdata/data/contexts.json). */
export interface Telling {
  /** Whether the manifest asks for `permission`; with no manifest, it asks for everything. */
  asks(permission: PermissionName): boolean
  /** Whether what `userId` plays may be told: their yes to `listening.read`, and no private listening. */
  playing(userId: string): boolean
}

/** The context as a renderer is told it: the song playing, in a status item's, an overlay's and a now-playing
 * panel's, only with `listening.read`, the member's yes and no private listening; a page panel's album or artist
 * only with `library.read`, and its playlist's id alone without it (testdata/data/contexts.json). */
export function toldOf<Kind extends keyof Rendered>(kind: Kind, context: RenderContexts[Kind], location: unknown, telling: Telling): RenderContexts[Kind] {
  const out: Record<string, unknown> = { ...context }
  const playingHere = kind === 'status' || kind === 'overlay' || (kind === 'panel' && (location === undefined || location === 'now-playing'))
  if (playingHere && !(telling.asks('listening.read') && telling.playing(String(out.userId)))) delete out.song
  if (kind === 'panel' && !telling.asks('library.read')) {
    delete out.album
    delete out.artist
    const playlist = out.playlist as { id?: unknown } | undefined
    if (playlist) out.playlist = { id: playlist.id }
  }
  return out as unknown as RenderContexts[Kind]
}

/** A declared surface's parts a mount and a render read. */
export type DeclaredItem = { render?: string; size?: { width: number; height: number }; location?: string } | undefined

/** The three, over what the entry registered (`one`) and what the manifest declares. */
export function createWork(one: One, declared: Declared, telling: Telling, open?: OpenRuns) {
  let runs = 0
  return {
    async render<Kind extends keyof Rendered>(kind: Kind, id: string, context: Partial<RenderContexts[Kind]> = {}): Promise<Rendered[Kind]> {
      const item = declared(DECLARED[kind], id) as DeclaredItem
      const renderer = one(RENDERERS[kind], id) as (context: RenderContexts[Kind]) => Awaitable<unknown>
      const told = toldOf(kind, contextOf(kind, CLIENT, context, item?.size), item?.location, telling)
      // An answer of nothing is null, as a mount reads it (mounted.ts).
      return READERS[kind](crossed((await renderer(told)) ?? null))
    },

    async runJob(id: string, start: MockJobStart = {}): Promise<MockJobRun> {
      declared('jobs', id)
      const handler = one('jobs.register', id) as JobHandler
      // The run jobs.start queued, when one waits, is the one that runs: its id, and its input and member unless the
      // test names others; while it runs, a start answers its id.
      const waiting = open?.take(id)
      const runId = waiting?.runId ?? `run-${++runs}`
      const input = start.input === undefined ? waiting?.input : (crossed(start.input) as JsonValue)
      const userId = start.userId ?? waiting?.userId
      const run: { runId: string; progress: MockProgress[]; again?: { after?: string } } = { runId, progress: [] }
      const ended = open?.running(id, runId)
      try {
        await handler({
          runId,
          ...(input === undefined ? {} : { input }),
          ...(userId === undefined ? {} : { userId }),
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
