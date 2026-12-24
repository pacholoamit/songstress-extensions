import { afterEach, describe, expect, it } from 'vitest'
import type { RenderContext, Screen } from '../api/index'
import { songstress as client } from '../client'
import { CLIENT_HOOKS, SERVER_HOOKS } from '../manifest/schema'
import { songstress as server } from '../server'
import { createMockHost, type MockHost } from '../testing'
import { UI_CAPS, UI_VERSION } from '../ui/caps'

// What a test calls beyond a hook and a command: a renderer, a job, a route,
// each called as Songstress calls it and answered as Songstress passes it on.

let host: MockHost | undefined

afterEach(() => {
  host?.remove()
  host = undefined
})

const mock = (...options: Parameters<typeof createMockHost>) => (host = createMockHost(...options))

const LIST: Screen = { type: 'list', sections: [{ title: 'Today', items: [{ type: 'row', id: 'a', title: 'Blue in Green' }] }] }

describe('render', () => {
  it('reads a page as every app draws it, its renderer told of the member on the web', async () => {
    const made = mock()
    const told: RenderContext[] = []
    server.ui.pages.register('recent', (context) => {
      told.push(context)
      return LIST
    })
    expect(await made.render('page', 'recent')).toEqual({ ok: true, tree: LIST })
    await made.render('page', 'recent', { userId: 'ana', params: { period: 'week' } })
    expect(told).toEqual([
      { userId: 'member', client: { platform: 'web', ui: UI_VERSION, capabilities: { clientCode: true, views: true, redraws: true } }, params: {} },
      expect.objectContaining({ userId: 'ana', params: { period: 'week' } }),
    ])
  })

  it('keeps what no app knows as needing a newer app, and refuses a page over the caps', async () => {
    const made = mock()
    server.ui.pages.register('newer', () => ({ type: 'detail', children: [{ type: 'hologram' }, { type: 'text', text: 'Still here' }] }) as never)
    const rows = Array.from({ length: UI_CAPS.items + 1 }, (_, n) => ({ type: 'row' as const, id: `r${n}`, title: `Row ${n}` }))
    server.ui.pages.register('long', () => ({ type: 'list', sections: [{ items: rows }] }))
    expect(await made.render('page', 'newer')).toEqual({
      ok: true,
      tree: { type: 'detail', children: [{ type: 'unknown', name: 'hologram' }, { type: 'text', text: 'Still here' }] },
    })
    expect(await made.render('page', 'long')).toEqual({ ok: false, reason: 'too-large' })
  })

  it('reads a panel with nothing to show as left out, and a status item as the player shows it', async () => {
    const made = mock({ side: 'client' })
    client.ui.panels.register('facts', (context) => (context.song ? { children: [{ type: 'text', text: context.song.title }] } : null))
    client.ui.status.register('sync', () => ({ text: 'Synced with the service', progress: 2 }))
    expect(await made.render('panel', 'facts')).toEqual({ ok: true, tree: null })
    expect(await made.render('panel', 'facts', { song: { id: 's1', title: 'So What', artist: 'Miles Davis' } })).toEqual({
      ok: true,
      tree: { children: [{ type: 'text', text: 'So What' }] },
    })
    expect(await made.render('status', 'sync')).toEqual({ text: 'Synced with the service'.slice(0, UI_CAPS.status), progress: 1 })
  })

  it('reads a renderer that answers nothing as one that answers null, as a mount does', async () => {
    const made = mock({ side: 'client' })
    client.ui.panels.register('quiet', () => undefined as never)
    expect(await made.render('panel', 'quiet')).toEqual({ ok: true, tree: null })
    const mounted = await made.mount('panel', 'quiet')
    expect(mounted.tree).toEqual({ ok: true, tree: null })
    await mounted.unmount()
  })

  it('refuses what the manifest does not declare, when it is given', async () => {
    const made = mock({ manifest: { contributes: { pages: [{ id: 'recent' }] } } })
    server.ui.pages.register('recent', () => LIST)
    server.ui.pages.register('hidden', () => LIST)
    await expect(made.render('page', 'recent')).resolves.toMatchObject({ ok: true })
    await expect(made.render('page', 'hidden')).rejects.toThrow('declares no pages "hidden"')
    await expect(made.render('panel', 'recent')).rejects.toThrow('declares no panels "recent"')
    // A mount refuses the same, as a promise does: rejected, never thrown.
    await expect(made.mount('page', 'hidden')).rejects.toThrow('declares no pages "hidden"')
  })
})

describe('runJob', () => {
  it('runs a job once, with its input as JSON and who started it, and keeps each progress', async () => {
    const made = mock()
    const seen: unknown[] = []
    server.jobs.register('sync', (run) => {
      seen.push(run.input, run.userId)
      run.progress(1, 2, 'first')
      run.progress(2)
    })
    const run = await made.runJob('sync', { input: { since: new Date(0) }, userId: 'ana' })
    expect(seen).toEqual([{ since: '1970-01-01T00:00:00.000Z' }, 'ana'])
    expect(run.progress).toEqual([{ done: 1, total: 2, note: 'first' }, { done: 2 }])
    expect((await made.runJob('sync')).runId).not.toBe(run.runId)
    expect(seen.slice(2)).toEqual([undefined, undefined])
  })

  it('says whether the run asked to run again, and after how long', async () => {
    const made = mock()
    server.jobs.register('slices', (run) => {
      if (run.input === 'more') run.again('10m')
    })
    expect((await made.runJob('slices', { input: 'more' })).again).toEqual({ after: '10m' })
    expect((await made.runJob('slices')).again).toBeUndefined()
  })

  it('fails as the handler failed', async () => {
    const made = mock()
    server.jobs.register('broken', () => {
      throw new Error('The service is down.')
    })
    await expect(made.runJob('broken')).rejects.toThrow('The service is down.')
  })
})

describe('request', () => {
  const manifest = {
    permissions: { routes: { reason: 'Answers its own page on the web.' } },
    contributes: { routes: [{ id: 'plays', method: 'POST', path: '/plays/:song' }] },
  }

  it('calls a route as a member, with its declared method, and answers its body as JSON', async () => {
    const made = mock({ manifest })
    server.routes.register('plays', (request) => ({ body: { ...request, at: new Date(0) } }))
    expect(await made.request('plays', { params: { song: 's1' }, body: { count: 2 } })).toEqual({
      status: 200,
      body: { method: 'POST', params: { song: 's1' }, query: {}, userId: 'member', body: { count: 2 }, at: '1970-01-01T00:00:00.000Z' },
    })
  })

  it('refuses another method, an undeclared route, and a status Songstress would not pass on', async () => {
    const made = mock({ manifest })
    server.routes.register('plays', () => ({ status: 302 }))
    await expect(made.request('plays', { method: 'GET' })).rejects.toThrow('declared for POST, not GET')
    await expect(made.request('charts')).rejects.toThrow('declares no routes "charts"')
    await expect(made.request('plays')).rejects.toThrow('answered 302')
  })

  it('takes GET, and the status the handler gave, when no manifest is given', async () => {
    const made = mock()
    server.routes.register('missing', (request) => ({ status: 404, body: { method: request.method, userId: request.userId } }))
    expect(await made.request('missing', { userId: undefined })).toEqual({ status: 404, body: { method: 'GET', userId: 'member' } })
  })

  it('refuses a handler that answers nothing', async () => {
    const made = mock()
    server.routes.register('silent', (() => undefined) as never)
    await expect(made.request('silent')).rejects.toThrow('answered nothing')
  })
})

describe('emit', () => {
  it.each([
    ['server', SERVER_HOOKS, server.hooks],
    ['client', CLIENT_HOOKS, client.hooks],
  ] as const)('fires every %s hook a manifest can list', async (side, hooks, api) => {
    const made = mock({ side })
    const heard: string[] = []
    for (const hook of hooks) (api as unknown as Record<string, (listener: () => void) => unknown>)[hook]!(() => heard.push(hook))
    const emit = made.emit as (hook: string) => Promise<void>
    for (const hook of hooks) await emit(hook)
    expect(heard).toEqual([...hooks])
  })
})

describe('what the code hands Songstress for later', () => {
  const manifest = {
    permissions: { jobs: { reason: 'Closes each day by itself.' } },
    hooks: { client: ['onMessage'] },
    contributes: { jobs: [{ id: 'sync', title: 'Sync' }] },
  }

  it('keeps each run jobs.start queues, with its input as JSON, its wait and who asked', async () => {
    const made = mock({ manifest })
    const first = await server.jobs.start('sync', { since: new Date(0) }, { after: '10m', userId: 'ana' })
    expect(made.started).toEqual([{ job: 'sync', runId: first, input: { since: '1970-01-01T00:00:00.000Z' }, after: '10m', userId: 'ana' }])
    await expect(server.jobs.start('elsewhere')).rejects.toThrow('declares no jobs "elsewhere"')
    await expect(server.jobs.start('sync', undefined, { after: '8d' })).rejects.toMatchObject({ code: 'invalid' })
  })

  // As the server queues (scheduler.go): one open run a job, waiting or running.
  it('answers a start while the job’s run waits or runs with that run’s id, and queues anew once it ended', async () => {
    const made = mock({ manifest })
    const seen: unknown[] = []
    server.jobs.register('sync', async (run) => {
      seen.push(run.runId, run.input, run.userId, await server.jobs.start('sync'))
    })
    const first = await server.jobs.start('sync', { since: 1 }, { userId: 'ana' })
    expect(await server.jobs.start('sync', { since: 2 })).toBe(first)
    // The run that waited is the one that runs, with what it was given; a start meanwhile answers its id.
    expect((await made.runJob('sync')).runId).toBe(first)
    expect(seen).toEqual([first, { since: 1 }, 'ana', first])
    const second = await server.jobs.start('sync')
    expect(second).not.toBe(first)
    expect(made.started.map((run) => run.runId)).toEqual([first, second])
    // What the test names wins over what the waiting run was given.
    await made.runJob('sync', { input: { since: 3 } })
    expect(seen.slice(4)).toEqual([second, { since: 3 }, undefined, second])
    // With none waiting (the job's own schedule) a run is one of its own, and holds the job's place while it runs.
    const own = await made.runJob('sync')
    expect(seen.slice(8)).toEqual([own.runId, undefined, undefined, own.runId])
    expect(made.started.map((run) => run.runId)).toEqual([first, second])
  })

  it('keeps the job open while any of two runs at once still runs', async () => {
    const made = mock({ manifest })
    const ends: (() => void)[] = []
    server.jobs.register('sync', () => new Promise<void>((end) => void ends.push(end)))
    const one = made.runJob('sync')
    const other = made.runJob('sync')
    await Promise.resolve()
    ends[0]?.()
    const ended = await one
    const running = await server.jobs.start('sync')
    expect(running).not.toBe(ended.runId)
    expect(made.started).toEqual([])
    ends[1]?.()
    expect((await other).runId).toBe(running)
    expect(await server.jobs.start('sync')).not.toBe(running)
  })

  it('keeps each message ui.post sends a member, and refuses what a server refuses', async () => {
    const made = mock({ manifest })
    await server.ui.post({ synced: 3 }, { userId: 'ana' })
    expect(made.posts).toEqual([{ userId: 'ana', message: { synced: 3 } }])
    await expect(server.ui.post({ synced: 3 }, {} as { userId: string })).rejects.toMatchObject({ code: 'invalid' })
    await expect(server.ui.post('x'.repeat(17 * 1024), { userId: 'ana' })).rejects.toMatchObject({ code: 'limit-exceeded' })
    made.remove()
    mock({ manifest: { hooks: { client: [] } } })
    await expect(server.ui.post({ synced: 3 }, { userId: 'ana' })).rejects.toThrow('lists no onMessage')
  })

  it('tells client code a message, and the lifecycle hooks, as any hook', async () => {
    const made = mock({ side: 'client' })
    const heard: unknown[] = []
    client.hooks.onMessage((message) => {
      heard.push(message)
    })
    await made.emit('onMessage', { synced: 3 })
    expect(heard).toEqual([{ synced: 3 }])
    made.remove()
    const owner = mock()
    server.hooks.onUpdate((event) => {
      heard.push(event.previousVersion)
    })
    await owner.emit('onUpdate', { version: '1.1.0', previousVersion: '1.0.0', at: '2026-11-27T00:00:00Z' })
    expect(heard.at(-1)).toBe('1.0.0')
  })
})
