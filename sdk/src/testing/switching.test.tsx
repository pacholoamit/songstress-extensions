import { afterEach, describe, expect, it } from 'vitest'
import { songstress as client } from '../client'
import { songstress as server } from '../server'
import { Button, Stack, Text } from '../ui'
import { createMockHost, openView, type MockHost } from '../testing'

// The admin switches an extension off (API 0.1.18), as the server and the
// apps do it then: the server tells onDisable before the code stops
// (apps/pocketbase internal/extensions/lifecycle.go, lastWord), when
// songstress.json lists it; the code stops, so all it registered ends; and an
// app no longer shows what it contributed (the web's ExtensionScreen shows
// its own "This page isn't here", the status items and overlays go).

let host: MockHost | undefined
afterEach(() => {
  host?.remove()
  host = undefined
})

const said = (tree: unknown) => JSON.stringify(tree)
const PAGES = [{ id: 'count', title: 'Count', render: 'server' }]

describe("the mock host's disable", () => {
  it('tells onDisable the version first, while the code still runs; then everything it registered ends', async () => {
    host = createMockHost({ manifest: { version: '1.2.0', hooks: { server: ['onDisable'] }, permissions: { storage: {} }, contributes: { commands: [{ id: 'add', title: 'Add' }] } } })
    const told: unknown[] = []
    server.commands.register('add', () => undefined)
    server.hooks.onDisable(async (event) => {
      told.push(event.version, typeof host?.registered('commands.register', 'add'))
      await server.storage.set('paused', true)
    })
    await host.disable()
    expect(told).toEqual(['1.2.0', 'function'])
    expect(await server.storage.get('paused')).toBe(true)
    await expect(host.run('add')).rejects.toThrow('Nothing is registered')
  })

  it('stops the code all the same when onDisable throws, as the server goes on; the test hears the throw', async () => {
    host = createMockHost()
    server.commands.register('add', () => undefined)
    server.hooks.onDisable(() => {
      throw new Error('The service did not answer.')
    })
    await expect(host.disable()).rejects.toThrow('The service did not answer.')
    await expect(host.run('add')).rejects.toThrow('Nothing is registered')
  })

  it('tells nothing to a listener songstress.json does not list, as the server tells it nothing', async () => {
    host = createMockHost({ manifest: { hooks: { server: [] } } })
    let told = 0
    server.hooks.onDisable(() => void (told += 1))
    await host.disable()
    expect(told).toBe(0)
  })

  it('a page the test holds shows none of it, as an app takes it down: a wait for that resolves, any other is refused', async () => {
    host = createMockHost({ manifest: { contributes: { pages: PAGES } } })
    server.ui.pages.register('count', () => (
      <Stack>
        <Text>Here</Text>
        <Button title="Press" onPress={{ type: 'refresh' }} />
      </Stack>
    ))
    const page = await host.mount('page', 'count')
    const gone = page.until(({ drawn }) => drawn === null)
    const never = page.until(({ drawn }) => said(drawn).includes('Elsewhere'))
    const renders = page.renders
    await host.disable()
    await gone
    await expect(never).rejects.toThrow('was unmounted')
    expect(page.drawn).toBeNull()
    expect(page.error?.message).toContain('switched off')
    expect(page.renders).toBe(renders)
    await expect(page.press('Press')).rejects.toThrow()
    await expect(host.mount('page', 'count')).rejects.toThrow('Nothing is registered')
  })

  it('renders nothing of the stopped code again: neither a render asked after, nor one that was on its way', async () => {
    host = createMockHost({ manifest: { contributes: { pages: PAGES } } })
    let asked = 0
    let answer: (() => void) | undefined
    server.ui.pages.register('count', async () => {
      asked += 1
      if (asked === 2) await new Promise<void>((resolve) => (answer = resolve))
      return <Text>{`Asked ${asked} times`}</Text>
    })
    const page = await host.mount('page', 'count')
    const late = page.rerender()
    await host.disable()
    answer?.()
    await late
    await page.rerender()
    expect(asked).toBe(2)
    expect(page.drawn).toBeNull()
    expect(page.error?.message).toContain('switched off')
  })

  it('in an app: its status item shows nothing, and its code is told nothing more as it goes', async () => {
    host = createMockHost({ side: 'client' })
    const heard: string[] = []
    client.ui.status.register('pet', () => {
      heard.push('render')
      return { text: 'Reyna' }
    })
    const status = await host.mount('status', 'pet')
    expect(status.drawn?.text).toBe('Reyna')
    heard.length = 0
    await host.disable()
    expect(status.drawn).toBeNull()
    expect(heard).toEqual([])
  })

  it('starts again as Songstress starts it: what the entry registers anew is there', async () => {
    host = createMockHost()
    server.commands.register('add', () => ({ action: { type: 'toast', message: 'One' } }))
    await host.disable()
    server.commands.register('add', () => ({ action: { type: 'toast', message: 'Two' } }))
    expect(await host.run('add')).toEqual({ action: { type: 'toast', message: 'Two' } })
  })

  // The server skips a run still queued once its extension is switched off (job_runs.go startQueued: the pass reads
  // only the installs switched on, scheduler.go pass, so the run's job is not declared: "skipped").
  it('a run of a job still waiting ends with the code, as the server skips it: the next start queues a new one', async () => {
    host = createMockHost({ manifest: { permissions: { jobs: {} }, contributes: { jobs: [{ id: 'sync', title: 'Sync' }] } } })
    server.jobs.register('sync', () => undefined)
    const first = await server.jobs.start('sync', { page: 1 })
    await host.disable()
    const ran: unknown[] = []
    server.jobs.register('sync', (run) => void ran.push(run.input))
    const next = await server.jobs.start('sync')
    expect(next).not.toBe(first)
    expect((await host.runJob('sync')).runId).toBe(next)
    expect(ran).toEqual([undefined])
  })

  // The web takes the view down once it reads the extension is off (ViewFrame.tsx heldBack: "This view isn't one
  // the app can show. It may have been switched off."): its frame and its code go.
  it('an in-app view the test opened closes, as an app takes it down, and takes no more input', async () => {
    host = createMockHost()
    const view = openView({ html: '<p id="count">0</p><button id="add">Add</button>', view: 'scope' })
    const never = view.until((opened) => opened.element('count').text === 'never')
    await host.disable()
    await expect(never).rejects.toThrow('the view was closed before what it waited for showed')
    await expect(view.click('add')).rejects.toThrow('The view is closed')
    await expect(view.type('add', 'x')).rejects.toThrow('The view is closed')
    await expect(view.draw('art', {})).rejects.toThrow('The view is closed')
  })

  it('closes the views it holds newest first, so what the test had before them is back', async () => {
    host = createMockHost()
    const slot = globalThis as { OffscreenCanvas?: unknown }
    const had = slot.OffscreenCanvas
    openView({ html: '<p id="a"></p>', view: 'one' })
    openView({ html: '<p id="b"></p>', view: 'two' })
    await host.disable()
    expect(slot.OffscreenCanvas).toBe(had)
  })
})
