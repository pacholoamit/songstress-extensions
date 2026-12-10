// The conformance suite's stand-in for an app (design section 9): a host
// that keeps the renderers an entry registers (through the SDK's own
// `songstress.ui.*.register`, so the host wrapper is in the path) and every
// push a mount makes through the bridge, and the calls an app makes of a
// mounted target. Shared by the suite's files; no test of its own.

import { vi } from 'vitest'
import { clientApi, serverApi } from '../../host'
import { flushNow } from '../runtime/schedule'

const HOST = Symbol.for('songstress.host')

/** A renderer as the host is handed it. */
export type Renderer = (context: unknown, session?: unknown) => Promise<unknown>

/** The render context an app at vocabulary 3 sends. */
export const CONTEXT = { userId: 'u1', client: { platform: 'web', ui: 3, capabilities: { clientCode: true, views: true, canvas: true } }, params: {} }

/** What a mount answered or pushed, with its tree parsed. */
export interface Update {
  n?: number
  ack?: number
  tree?: unknown
  error?: { message: string; stack?: string }
  handled?: boolean
  action?: unknown
  gone?: boolean
  mount?: string
}

const parsed = (value: unknown): Update => {
  const raw = value as Record<string, unknown>
  return typeof raw?.tree === 'string' ? { ...raw, tree: JSON.parse(raw.tree) } : (raw as Update)
}

export interface Stage {
  /** Every push through the bridge, parsed, in order. */
  readonly pushes: Update[]
  /** What the log said: `level text`. */
  readonly said: string[]
  /** Registers a renderer as an entry would, and answers it as the host was handed it. */
  register(render: (context: never) => unknown, options?: { kind?: 'page' | 'panel' | 'status'; side?: 'client' | 'server'; id?: string }): Renderer
  /** Mounts `renderer` under `mount`. */
  mount(renderer: Renderer, mount?: string, context?: unknown): Promise<Update>
  /** Sends a mount a new context. */
  context(renderer: Renderer, mount?: string, context?: unknown): Promise<Update>
  /** A control's event. */
  event(renderer: Renderer, handler: number, payload?: unknown, seq?: number, mount?: string): Promise<Update>
  /** Takes a mount down. */
  unmount(renderer: Renderer, mount?: string): Promise<Update>
  /** Holds every push unanswered until `release` (the flow rule). */
  hold(): void
  release(): Promise<void>
  /** A flush now, and the pushes it made on their way. */
  flush(): Promise<void>
  /** Unmounts what the stage mounted, and lets the host go. */
  end(): Promise<void>
}

/** Lets promises settle. */
export const settled = async (): Promise<void> => {
  for (let turn = 0; turn < 5; turn++) await Promise.resolve()
}

export function stage(side: 'client' | 'server' = 'client'): Stage {
  const pushes: Update[] = []
  const said: string[] = []
  const renderers: Renderer[] = []
  const mounted = new Map<string, Renderer>()
  let held: (() => void)[] | null = null
  for (const level of ['info', 'warn', 'error'] as const) {
    vi.spyOn(console, level).mockImplementation((...words: unknown[]) => void said.push(`${level} ${words.join(' ')}`))
  }
  ;(globalThis as Record<symbol, unknown>)[HOST] = {
    call(member: string, args: unknown[]) {
      if (member === '$ui.render') {
        pushes.push(parsed(args[0]))
        if (!held) return Promise.resolve(null)
        return new Promise<null>((resolve) => held?.push(() => resolve(null)))
      }
      if (member === 'host.info') return Promise.resolve({ side })
      if (member.endsWith('.register')) {
        renderers.push(args[1] as Renderer)
        return { dispose: () => undefined }
      }
      return Promise.resolve(null)
    },
  }
  const call = async (renderer: Renderer, context: unknown, session: Record<string, unknown>) => parsed(await renderer(context, session))
  const self: Stage = {
    pushes,
    said,
    register(render, { kind = 'page', side: entry = 'client', id = 'target' } = {}) {
      const api = entry === 'server' ? serverApi : clientApi
      const by = { page: api.ui.pages, panel: api.ui.panels, status: api.ui.status }[kind] as { register(id: string, render: unknown): unknown }
      by.register(id, render)
      return renderers[renderers.length - 1] as Renderer
    },
    mount(renderer, mount = 'page:target#1', context = CONTEXT) {
      mounted.set(mount, renderer)
      return call(renderer, context, { mount, op: 'mount' })
    },
    context: (renderer, mount = 'page:target#1', context = CONTEXT) => call(renderer, context, { mount, op: 'context' }),
    event: (renderer, handler, payload = null, seq = 0, mount = 'page:target#1') => call(renderer, null, { mount, op: 'event', handler, payload, seq }),
    unmount(renderer, mount = 'page:target#1') {
      mounted.delete(mount)
      return call(renderer, null, { mount, op: 'unmount' })
    },
    hold() {
      held = []
    },
    async release() {
      const waiting = held ?? []
      held = null
      for (const answer of waiting) answer()
      await settled()
    },
    async flush() {
      flushNow()
      await settled()
    },
    async end() {
      held = null
      for (const [mount, renderer] of mounted) await renderer(null, { mount, op: 'unmount' })
      mounted.clear()
      delete (globalThis as Record<symbol, unknown>)[HOST]
      vi.restoreAllMocks()
    },
  }
  return self
}

/** A node of a tree, by what `test` says of it. */
export function find(tree: unknown, test: (node: Record<string, unknown>) => boolean): Record<string, unknown> | undefined {
  if (Array.isArray(tree)) {
    for (const item of tree) {
      const found = find(item, test)
      if (found) return found
    }
    return undefined
  }
  if (tree === null || typeof tree !== 'object') return undefined
  const node = tree as Record<string, unknown>
  if (test(node)) return node
  for (const value of Object.values(node)) {
    const found = find(value, test)
    if (found) return found
  }
  return undefined
}

/** The handler id a control's place holds: the node whose `title` or
 * `label` is `name`, at `prop` (`action` by default). */
export function handlerOf(tree: unknown, name: string, prop = 'action'): number {
  const node = find(tree, (each) => each.title === name || each.label === name)
  const handler = (node?.[prop] as { $handler?: number } | undefined)?.$handler
  if (typeof handler !== 'number') throw new Error(`no handler at ${name}.${prop}`)
  return handler
}
