import { afterEach, describe, expect, it, vi } from 'vitest'
import { songstress as client } from '../client'
import { HOST_KEY, type HostBridge } from '../host'
import { songstress as server } from '../server'
import { holdRefusedCase, REFUSED_CASES } from '../test/refused'
import { createMockHost, type MockHost } from '../testing'

// The mock host's grants as a test changes them (API 0.1.17): a register
// refused for a permission asked for is unheard until host.setGranted grants
// it, said once for the permission, as the server and the apps hold it
// (testdata/data/refused-registers.json, here through the host's bridge).

let host: MockHost | undefined
afterEach(() => {
  host?.remove()
  host = undefined
  vi.restoreAllMocks()
})

const bridge = () => (globalThis as { [HOST_KEY]?: HostBridge })[HOST_KEY] as HostBridge
const SONG = { id: 's1', title: 'A', artist: 'B' }

describe('a register whose permission is not granted, on the mock host (testdata/data/refused-registers.json)', () => {
  it.each(REFUSED_CASES)('$side: $name', async (c) => {
    await holdRefusedCase(c, () => (member, args) => bridge().call(member, args))
  })
})

/** A manifest that asks for `asked`, each with a reason. */
const asking = (asked: readonly string[]) => ({ permissions: Object.fromEntries(asked.map((name) => [name, { reason: 'To show how.' }])) })

describe('player.control, each member\'s own yes from API 0.1.18', () => {
  const playing = { queue: [SONG], playing: true }

  it('refuses the player until the member said yes, as an app does', async () => {
    host = createMockHost({ side: 'client', manifest: asking(['player.control']), library: { yes: { member: [] } }, player: playing })
    await expect(client.player.pause()).rejects.toMatchObject({ code: 'permission-denied' })
    expect(await client.host.permissions()).toEqual({ 'player.control': 'ask-member' })
    expect(host.player.playing).toBe(true)
    host.setGranted(['player.control'], { userId: 'member' })
    await client.player.pause()
    expect(host.player.playing).toBe(false)
  })

  it('goes by the admin\'s grant alone on a server before 0.1.18, which asks no member', async () => {
    host = createMockHost({ side: 'client', versions: { server: '0.1.17' }, manifest: asking(['player.control']), library: { yes: { member: [] } }, player: playing })
    expect(await client.host.permissions()).toEqual({ 'player.control': 'granted' })
    await client.player.pause()
    expect(host.player.playing).toBe(false)
  })
})

describe("the mock host's setGranted", () => {

  it('answers host.permissions from the grants it sets, the admin’s and a member’s own', async () => {
    host = createMockHost({ manifest: asking(['jobs', 'listening.read']), granted: [] })
    expect(await server.host.permissions({ userId: 'ana' })).toEqual({ jobs: 'ask-admin', 'listening.read': 'ask-admin' })
    host.setGranted(['jobs', 'listening.read'])
    expect(await server.host.permissions({ userId: 'ana' })).toEqual({ jobs: 'granted', 'listening.read': 'granted' })
    host.setGranted([], { userId: 'ana' })
    expect(await server.host.permissions({ userId: 'ana' })).toEqual({ jobs: 'granted', 'listening.read': 'ask-member' })
    // Another member left out of the yeses still said yes to everything.
    expect(await server.host.permissions({ userId: 'ben' })).toEqual({ jobs: 'granted', 'listening.read': 'granted' })
  })

  it('ends every registration when the admin’s grants change, as the entry’s start again does; the same grants end none', () => {
    host = createMockHost({ manifest: asking(['jobs', 'storage']), granted: ['jobs'] })
    server.jobs.register('tidy', () => undefined)
    host.setGranted(['jobs'])
    expect(() => host?.registered('jobs.register', 'tidy')).not.toThrow()
    host.setGranted(['jobs', 'storage'])
    expect(() => host?.registered('jobs.register', 'tidy')).toThrow(/Nothing is registered/)
  })

  it('ends nothing when what it sets was granted already: every permission, as a mock host with no grants named holds', () => {
    host = createMockHost({ side: 'client', manifest: asking(['jobs', 'listening.read']) })
    client.hooks.onPlay(() => undefined)
    host.setGranted(['jobs', 'listening.read'])
    host.setGranted(['listening.read'], { userId: 'member' })
    expect(() => host?.registered('hooks.onPlay')).not.toThrow()
  })

  it('takes a register away again when the grant is taken back', () => {
    host = createMockHost({ manifest: asking(['jobs']) })
    server.jobs.register('tidy', () => undefined)
    host.setGranted([])
    expect(typeof server.jobs.register('tidy', () => undefined).dispose).toBe('function')
    expect(() => host?.registered('jobs.register', 'tidy')).toThrow(/Nothing is registered/)
  })

  it('says an unheard register once for each permission while the entry runs, and again once it starts again', () => {
    const warned = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    host = createMockHost({ manifest: { id: 'acme.guide', ...asking(['jobs', 'routes', 'storage']) }, granted: [] })
    server.jobs.register('tidy', () => undefined)
    server.jobs.register('sweep', () => undefined)
    server.routes.register('hello', () => ({ status: 200 }))
    const line = (member: string, permission: string) =>
      `[acme.guide] unheard: ${member} needs the ${permission} permission, which is not granted: registers that need it register nothing until it is`
    expect(warned.mock.calls).toEqual([[line('jobs.register', 'jobs')], [line('routes.register', 'routes')]])
    // Songstress starts the entry again for the grant: what is still unheard is said again.
    host.setGranted(['storage'])
    server.jobs.register('tidy', () => undefined)
    expect(warned.mock.calls.slice(2)).toEqual([[line('jobs.register', 'jobs')]])
  })

  it('on the server, a member’s yes starts nothing again: it changes whom a hook tells', async () => {
    host = createMockHost({ manifest: { ...asking(['listening.read']), hooks: { server: ['onScrobble'] } }, library: { yes: { ana: [] } } })
    const heard = vi.fn()
    server.hooks.onScrobble(heard)
    host.setGranted(['listening.read'], { userId: 'ana' })
    await host.emit('onScrobble', SONG, { userId: 'ana', playedAt: '2026-12-11T10:00:00Z' })
    expect(heard).toHaveBeenCalledTimes(1)
  })

  it('in an app, the member signed in’s yes starts the entry again, and a hook’s emit says why nothing listens until then', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    host = createMockHost({ side: 'client', manifest: { ...asking(['listening.read']), hooks: { client: ['onPlay'] } }, library: { yes: { member: [] } } })
    client.hooks.onPlay(() => undefined)
    await expect(host.emit('onPlay', SONG, {} as never)).rejects.toThrow(
      'Nothing listens to onPlay: its listener is unheard, as the listening.read permission is not granted here (host.setGranted).',
    )
    host.setGranted(['listening.read'], { userId: 'member' })
    client.hooks.onPlay(() => undefined)
    await expect(host.emit('onPlay', SONG, {} as never)).resolves.toBeUndefined()
  })

  it('in an app, a hook the manifest does not ask the permission of is unheard, as every app takes it, and says what to add; on the server it throws (the 12-11 ruling)', async () => {
    const warned = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    host = createMockHost({ side: 'client', manifest: { ...asking(['storage']), hooks: { client: ['onPlay'] } } })
    expect(typeof client.hooks.onPlay(() => undefined).dispose).toBe('function')
    client.hooks.onTrackChange(() => undefined)
    const line = 'hooks.onPlay needs the listening.read permission, which songstress.json does not ask for: add "listening.read" to its permissions'
    expect(warned.mock.calls).toEqual([[`[mock.extension] unheard: ${line}`]])
    await expect(host.emit('onPlay', SONG, {} as never)).rejects.toThrow(
      'Nothing listens to onPlay: its listener is unheard, as songstress.json does not ask for the listening.read permission: add "listening.read" to its permissions.',
    )
    host.remove()
    host = createMockHost({ manifest: { ...asking(['storage']), hooks: { server: ['onScrobble'] } } })
    expect(() => server.hooks.onScrobble(() => undefined)).toThrow(
      expect.objectContaining({ code: 'permission-denied', message: line.replace('hooks.onPlay', 'hooks.onScrobble') }),
    )
  })
})
