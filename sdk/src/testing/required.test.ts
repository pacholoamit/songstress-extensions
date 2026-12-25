import { readFileSync } from 'node:fs'
import { afterEach, describe, expect, it } from 'vitest'
import type { ProviderContext, SettingValue } from '../api/index'
import { songstress as client } from '../client'
import { songstress as server } from '../server'
import { createMockHost, type MockHost } from '../testing'

// A required setting that is empty, on the mock host: what Songstress holds
// back, the mock throws for, naming the setting to give. Held to the golden
// table the server and the apps are held to (testdata/data/required-settings.json).

interface State {
  name: string
  saved: Record<string, SettingValue>
  lacks: Record<'server' | 'member' | 'device', string | null>
}
interface Call {
  call: string
  what: string
  side: 'server' | 'client'
  for: 'server' | 'member' | 'device' | 'never'
  held?: 'passed by' | 'waits' | 'refused'
}
const TABLE = JSON.parse(readFileSync(new URL('../../testdata/data/required-settings.json', import.meta.url), 'utf8')) as {
  settings: object[]
  states: State[]
  calls: Call[]
}
/** A manifest with something of every kind, its code in the entry of one side. */
const manifestOf = (run: Call['side']) => ({
  hooks: { server: ['onEnable', 'onScanComplete', 'onFavorite'], client: ['onPlay'] },
  permissions: Object.fromEntries(['library.read', 'listening.read', 'jobs', 'routes', 'providers', 'secrets', 'storage'].map((name) => [name, { reason: 'To count what runs.' }])),
  contributes: {
    commands: [
      { id: 'go', title: 'Go', run },
      { id: 'check', title: 'Check', run },
    ],
    menus: { sidebar: [{ command: 'go' }], 'settings/actions': [{ command: 'check' }] },
    pages: [{ id: 'home', title: 'Home', render: run }],
    panels: [{ id: 'shelf', title: 'Shelf', location: 'home', render: run }],
    status: [{ id: 'now', title: 'Now', render: run }],
    overlays: [{ id: 'pet', title: 'Pet', render: run, size: { width: 160, height: 120 } }],
    jobs: [
      { id: 'tick', title: 'Tick', every: '1h' },
      { id: 'sync', title: 'Sync' },
    ],
    routes: [{ id: 'ping', method: 'GET', path: '/ping' }],
    providers: { search: [{ id: 'tones', types: ['track'] }] },
    signIn: { scope: 'server', title: 'Tones' },
    settings: TABLE.settings,
  },
})
const MANIFEST = manifestOf('server')

let host: MockHost
afterEach(() => host.remove())

/** An entry of each side with something of every kind, which keeps the name of each call that ran it. */
const ENTRIES = {
  server(ran: string[]) {
    server.hooks.onScanComplete(() => void ran.push('hook'))
    server.hooks.onFavorite(() => void ran.push('own hook'))
    server.hooks.onEnable(() => void ran.push('lifecycle'))
    server.settings.onChange(({ key }) => void (key === 'banner' ? ran.push('change') : key === 'nickname' && ran.push('own change')))
    server.jobs.register('tick', () => void ran.push('schedule'))
    server.jobs.register('sync', () => void ran.push('job'))
    server.commands.register('go', () => void ran.push('command'))
    server.commands.register('check', () => void ran.push('settings command'))
    server.ui.pages.register('home', () => (ran.push('page'), { type: 'detail', children: [] }))
    server.ui.panels.register('shelf', () => (ran.push('panel'), null))
    server.ui.status.register('now', () => (ran.push('status'), null))
    server.ui.overlays.register('pet', () => (ran.push('overlay'), null))
    server.routes.register('ping', () => (ran.push('route'), { body: 'pong' }))
    server.providers.search.register('tones', { search: (_, { userId }: ProviderContext) => (ran.push(userId ? 'own provider' : 'provider'), { tracks: [] }) })
    server.signIn.register({ start: ({ state }) => (ran.push('sign-in'), { url: `https://tones.example/?state=${state}` }), finish: () => ({ account: 'ada' }) })
  },
  client(ran: string[]) {
    client.hooks.onPlay(() => void ran.push('hook'))
    client.commands.register('go', () => void ran.push('command'))
    client.commands.register('check', () => void ran.push('settings command'))
    client.ui.pages.register('home', () => (ran.push('page'), { type: 'detail', children: [] }))
    client.ui.panels.register('shelf', () => (ran.push('panel'), null))
    client.ui.status.register('now', () => (ran.push('status'), null))
    client.ui.overlays.register('pet', () => (ran.push('overlay'), null))
  },
}

const AT = '2026-12-24T10:00:00Z'
const SONG = { id: 's1', title: 'So What', artist: 'Miles Davis' }
const QUERY = { text: 'blue', types: ['track' as const], limit: 5, offset: 0 }

/** Each call of the table, made on the mock host as a test makes it. */
const CALLS: Record<Call['side'], Record<string, () => Promise<unknown>>> = {
  server: {
    hook: () => host.emit('onScanComplete', { startedAt: AT, finishedAt: AT, added: 1, changed: 0, removed: 0 }),
    'own hook': () => host.emit('onFavorite', { type: 'song', song: SONG }, { userId: 'member', favorite: true, at: AT }),
    lifecycle: () => host.emit('onEnable', { version: '1.0.0', at: AT }),
    change: () => host.setSetting('banner', 'Hello'),
    'own change': () => host.setSetting('nickname', 'Ada', { userId: 'member' }),
    schedule: () => host.runJob('tick'),
    job: () => host.runJob('sync', { userId: 'member' }),
    command: () => host.run('go'),
    'settings command': () => host.run('check'),
    page: () => host.render('page', 'home'),
    panel: () => host.render('panel', 'shelf'),
    status: () => host.render('status', 'now'),
    overlay: () => host.mount('overlay', 'pet').then((mounted) => mounted.unmount()),
    route: () => host.request('ping'),
    provider: async () => host.provider('search', 'tones').search(QUERY, {}),
    'own provider': async () => host.provider('search', 'tones').search(QUERY, { userId: 'member' }),
    'sign-in': async () => host.registered<{ start(ask: { state: string }): unknown }>('signIn.register').start({ state: 'x' }),
  },
  client: {
    hook: () => host.emit('onPlay', SONG, { song: SONG, playing: true, positionS: 0, durationS: 100, volume: 1 } as never),
    command: () => host.run('go'),
    'settings command': () => host.run('check', undefined, { source: 'input', location: 'settings/actions', answer: 'this' }),
    page: () => host.render('page', 'home'),
    panel: () => host.mount('panel', 'shelf').then((mounted) => mounted.unmount()),
    status: () => host.render('status', 'now'),
    overlay: () => host.render('overlay', 'pet'),
  },
}

describe('a required setting that is empty (testdata/data/required-settings.json)', () => {
  describe.each(TABLE.states)('$name', ({ saved, lacks }) => {
    it.each(TABLE.calls)('$side: $what', async (c) => {
      const missing = c.for === 'never' ? null : lacks[c.for]
      host = createMockHost({ side: c.side, manifest: manifestOf(c.side), settings: saved })
      const ran: string[] = []
      ENTRIES[c.side](ran)
      const made = CALLS[c.side][c.call]
      expect(made, `no such call here: ${c.call}`).toBeDefined()
      if (missing === null) {
        await made?.()
        expect(ran).toEqual([c.call])
        return
      }
      // A save is a person's, and never fails: its word waits. Everything else says which setting to give.
      if (c.call.endsWith('change')) await made?.()
      else await expect(made?.()).rejects.toThrow(`the required setting "${missing}" is empty`)
      expect(ran).toEqual([])
    })
  })
})

describe('a button of the settings page', () => {
  it('is run from there, unless a test says otherwise: it may be what fills the setting in', async () => {
    host = createMockHost({ manifest: MANIFEST })
    const from: unknown[] = []
    server.commands.register('check', (_, { source, location }) => void from.push([source, location]))
    server.commands.register('go', () => undefined)
    await host.run('check')
    await host.run('check', undefined, { source: 'input', location: 'settings/actions', answer: 'this' })
    expect(from).toEqual([
      ['settings', undefined],
      ['input', 'settings/actions'],
    ])
    await expect(host.run('check', undefined, { source: 'menu' })).rejects.toThrow('the required setting "address" is empty')
    await expect(host.run('go')).rejects.toThrow('the required setting "address" is empty')
  })
})

describe('a button of the settings page that the sidebar holds too', () => {
  it('is run from a menu, as a person may find it there', async () => {
    const contributes = { ...MANIFEST.contributes, sidebar: [{ id: 'check', title: 'Check', command: 'check' }] }
    host = createMockHost({ manifest: { ...MANIFEST, contributes } })
    server.commands.register('check', () => undefined)
    await expect(host.run('check')).rejects.toThrow('the required setting "address" is empty')
  })
})

describe('filling the last required setting in', () => {
  it('tells what was saved meanwhile, each setting once with what it holds then', async () => {
    host = createMockHost({ manifest: MANIFEST })
    const heard: unknown[] = []
    server.settings.onChange((change) => void heard.push(change))
    await host.setSetting('address', 'https://one.example')
    await host.setSetting('banner', 'Hello')
    await host.setSetting('address', 'https://two.example')
    await host.setSetting('banner', undefined)
    await host.setSetting('nickname', 'Ada', { userId: 'ana' })
    expect(heard).toEqual([])
    await host.setSetting('token', 't0ken')
    // The banner holds again what it held at first: nothing changed. Ana's own waits for her account.
    expect(heard).toEqual([
      { key: 'address', value: 'https://two.example' },
      { key: 'token', value: 't0ken' },
    ])
    await host.setSetting('account', 'ada', { userId: 'ana' })
    expect(heard.slice(2)).toEqual([
      { key: 'nickname', value: 'Ada', userId: 'ana' },
      { key: 'account', value: 'ada', userId: 'ana' },
    ])
  })

  it('lets each member’s calls through on their own', async () => {
    host = createMockHost({ manifest: MANIFEST, settings: { address: 'https://one.example', token: 't0ken' } })
    const ran: string[] = []
    ENTRIES.server(ran)
    await host.setSetting('account', 'ada', { userId: 'ana' })
    await host.run('go', undefined, { userId: 'ana' })
    await expect(host.run('go', undefined, { userId: 'ben' })).rejects.toThrow('host.setSetting(\'account\', …, { userId: \'ben\' })')
    expect(ran).toEqual(['command'])
  })
})
