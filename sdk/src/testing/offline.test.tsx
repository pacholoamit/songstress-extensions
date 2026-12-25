import { afterEach, describe, expect, it, vi } from 'vitest'
import { SongstressError } from '../api/common'
import { songstress } from '../client'
import { createMockHost, mount, type MockHost } from '../testing'
import { Button, createStoredStore, useConfirmed, useStore } from '../ui'

// The mock app while it cannot reach the server (offline.ts; the apps' offline keeper, API 0.1.18): the code's stored
// state is answered from the app's copy on the device, unconfirmed while changes made there wait, and what waits is
// sent when `reconnect()` brings the server back. Each step is awaited: nothing here waits on a clock.

const STORAGE = { permissions: { storage: {} } }

let made: MockHost[] = []
afterEach(() => {
  for (const host of made) host.remove()
  made = []
})
const app = (options: Parameters<typeof createMockHost>[0] = {}): MockHost => {
  const host = createMockHost({ side: 'client', manifest: STORAGE, ...options })
  made.push(host)
  return host
}

/** What the code is told of the member's part, each change in the order it came. */
function listening(): unknown[] {
  const told: unknown[] = []
  songstress.storage.onChange((change) => void told.push(change))
  return told
}

const keyOf = (change: unknown): string | undefined => (change as { key?: string }).key

describe('the mock app offline', () => {
  it('answers a write from the device, unconfirmed, keeps it from the server, and sends it when the app reconnects', async () => {
    const host = app()
    await host.setStored('prefs', { pet: 'prince', size: 'medium' }, { missed: true })
    expect(await songstress.storage.read('prefs')).toEqual({ value: { pet: 'prince', size: 'medium' }, revision: 1 })
    const told = listening()
    await host.offline()
    expect(await songstress.storage.patch('prefs', { pet: 'reyna' })).toEqual({ value: { pet: 'reyna', size: 'medium' }, revision: 1, confirmed: false })
    expect(await songstress.storage.set('count', 3)).toEqual({ written: true, revision: 0, value: 3, confirmed: false })
    expect(await songstress.storage.read('prefs')).toEqual({ value: { pet: 'reyna', size: 'medium' }, revision: 1, confirmed: false })
    await host.setStored('other', 1, { missed: true })
    expect(told).toEqual([])
    await host.reconnect()
    // Key by key, in the order each first waited; each told once its changes went; then any key (the connection back).
    expect(told).toContainEqual({ key: 'prefs', revision: 3 })
    expect(told).toContainEqual({ key: 'count', revision: 4 })
    expect(told.findIndex((change) => keyOf(change) === 'prefs')).toBeLessThan(told.findIndex((change) => keyOf(change) === 'count'))
    expect(told.at(-1)).toEqual({})
    expect(told.filter((change) => keyOf(change) === undefined)).toHaveLength(1)
    expect(await songstress.storage.read('prefs')).toEqual({ value: { pet: 'reyna', size: 'medium' }, revision: 3 })
    expect(await songstress.storage.get('count')).toBe(3)
  })

  it('sends each change made away in the order it was made: on one field, the later one stays', async () => {
    const host = app()
    await host.setStored('prefs', { pet: 'prince', size: 'medium' }, { missed: true })
    await songstress.storage.read('prefs')
    await host.offline()
    await songstress.storage.patch('prefs', { pet: 'reyna' })
    await songstress.storage.patch('prefs', { size: 'large' })
    await songstress.storage.patch('prefs', { pet: 'edward' })
    // Made elsewhere meanwhile, on another field: it stays too.
    await host.setStored('prefs', { pet: 'prince', size: 'medium', shown: false }, { missed: true })
    await host.reconnect()
    expect(await songstress.storage.read('prefs')).toEqual({ value: { pet: 'edward', size: 'large', shown: false }, revision: 5 })
    const sent = host.calls.filter((call) => call.member === 'storage.patch').map((call) => call.args[1])
    expect(sent).toEqual([{ pet: 'reyna' }, { size: 'large' }, { pet: 'edward' }])
  })

  it('reads only what the device keeps, and refuses a write with options and a list, while away', async () => {
    const host = app()
    await host.setStored('prefs', { pet: 'prince' }, { missed: true })
    await songstress.storage.get('prefs')
    await host.offline()
    // A change made elsewhere meanwhile: the app cannot hear it.
    await host.setStored('prefs', { pet: 'edward' }, { missed: true })
    expect(await songstress.storage.get('prefs')).toEqual({ pet: 'prince' })
    expect(await songstress.storage.read('prefs')).toEqual({ value: { pet: 'prince' }, revision: 0 })
    await expect(songstress.storage.read('never-read')).rejects.toMatchObject({ code: 'failed' })
    await expect(songstress.storage.set('prefs', { pet: 'reyna' }, { ifRevision: 1 })).rejects.toMatchObject({ code: 'not-available' })
    await expect(songstress.storage.keys()).rejects.toMatchObject({ code: 'failed' })
    await host.reconnect()
    expect(await songstress.storage.get('prefs')).toEqual({ pet: 'edward' })
    expect(await songstress.storage.keys()).toEqual(['prefs'])
  })

  it('keeps a set whose options name nothing ({}, { ifRevision: undefined }) as a plain write, as the app does', async () => {
    const host = app()
    await host.setStored('prefs', { pet: 'prince' }, { missed: true })
    await songstress.storage.get('prefs')
    await host.offline()
    expect(await songstress.storage.set('prefs', { pet: 'reyna' }, {})).toMatchObject({ written: true, confirmed: false })
    expect(await songstress.storage.set('prefs', { pet: 'edward' }, { ifRevision: undefined })).toMatchObject({ written: true, confirmed: false })
    await host.reconnect()
    expect(await songstress.storage.get('prefs')).toEqual({ pet: 'edward' })
  })

  it('drops a change the server refuses when it is sent, says so in the log, and tells its key with no revision', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const host = app({ answers: { 'storage.patch': () => Promise.reject(new SongstressError('limit-exceeded', 'a value is 256 KiB at most')) } })
    await host.setStored('prefs', { pet: 'prince' }, { missed: true })
    await songstress.storage.read('prefs')
    await host.offline()
    await songstress.storage.patch('prefs', { pet: 'reyna' })
    await songstress.storage.set('count', 3)
    const told = listening()
    await host.reconnect()
    expect(warn).toHaveBeenCalledWith('storage: a change to "prefs" made on this device was refused by the server and is dropped: a value is 256 KiB at most')
    expect(told).toContainEqual({ key: 'prefs' })
    expect(told).not.toContainEqual(expect.objectContaining({ key: 'prefs', revision: expect.any(Number) }))
    expect(await songstress.storage.read('prefs')).toEqual({ value: { pet: 'prince' }, revision: 1 })
    // A key that cannot be sent holds back no other.
    expect(await songstress.storage.get('count')).toBe(3)
    warn.mockRestore()
  })

  it('keeps a change the server fails for another reason waiting, unconfirmed, for the next reconnect', async () => {
    let failing = true
    const patch = (_key: string, change: unknown) => (failing ? Promise.reject(new SongstressError('failed', 'the server failed')) : { value: change, revision: 9 })
    const host = app({ answers: { 'storage.patch': patch } })
    await host.setStored('prefs', { pet: 'prince' }, { missed: true })
    await songstress.storage.read('prefs')
    await host.offline()
    await songstress.storage.patch('prefs', { pet: 'reyna' })
    const told = listening()
    await host.reconnect()
    expect(told).toEqual([{}])
    expect(await songstress.storage.read('prefs')).toEqual({ value: { pet: 'reyna' }, revision: 1, confirmed: false })
    failing = false
    await host.reconnect()
    expect(told).toEqual([{}, { key: 'prefs', revision: 9 }, {}])
  })

  it('keeps a patch made away from a server before 0.1.16 too, and sends it as the whole value it makes of what the server holds', async () => {
    const host = app({ versions: { server: '0.1.15' } })
    await host.setStored('prefs', { pet: 'prince', size: 'medium' }, { missed: true })
    await songstress.storage.get('prefs')
    await host.offline()
    expect(await songstress.storage.patch('prefs', { pet: 'reyna' })).toEqual({ value: { pet: 'reyna', size: 'medium' }, revision: 0, confirmed: false })
    // Changed elsewhere meanwhile, another field: the whole value is made of what the server holds when it is sent.
    await host.setStored('prefs', { pet: 'prince', size: 'large' }, { missed: true })
    await host.reconnect()
    expect(await songstress.storage.get('prefs')).toEqual({ pet: 'reyna', size: 'large' })
    // Online, the old server refuses a patch, as before.
    await expect(songstress.storage.patch('prefs', { pet: 'edward' })).rejects.toMatchObject({ code: 'not-available' })
  })

  it('lets a press settle what it set off: a mounted surface shows the store’s answer from the device when the press resolves', async () => {
    const host = app()
    const prefs = createStoredStore('prefs', { pet: 'prince' })
    function Pet() {
      const pet = useStore(prefs, (state) => state.pet)
      return <Button title={`${pet} ${useConfirmed(prefs) ? 'saved' : 'waiting'}`} onPress={() => prefs.setState({ pet: 'reyna' })} />
    }
    const page = await mount(<Pet />)
    await host.offline()
    await page.press('prince saved')
    expect(JSON.stringify(page.tree)).toContain('reyna waiting')
    await host.reconnect()
    expect(JSON.stringify(page.tree)).toContain('reyna saved')
    await page.unmount()
  })

  it('fails each other call that goes to the server as the apps fail it, answers what the device answers, and reconnect() restores', async () => {
    const SONG = { id: 's1', title: 'So What', artist: 'Miles Davis' }
    const host = app({
      manifest: {
        permissions: { storage: {}, 'library.read': {}, 'listening.read': {}, 'player.control': {}, network: { hosts: ['example.com'] } },
        contributes: { settings: [{ key: 'look', title: 'Look', type: 'string', scope: 'device', default: 'dark' }, { key: 'region', title: 'Region', type: 'string', default: 'eu' }] },
      },
      library: { songs: [SONG] },
      player: { queue: [SONG], playing: true },
      fetch: () => ({ body: 'ok' }),
    })
    songstress.commands.register('mine', () => ({ value: 'ran' }))
    await host.offline()
    const unanswered = { code: 'failed', message: 'the server did not answer' }
    const servers = [
      () => songstress.library.listSongs(),
      () => songstress.listening.now(),
      () => songstress.net.fetch('https://example.com/a'),
      () => songstress.host.permissions(),
      () => songstress.storage.files.list(),
      () => songstress.commands.execute('theirs'),
      () => songstress.settings.get('region'),
    ]
    for (const call of servers) await expect(call()).rejects.toMatchObject(unanswered)
    expect(host.requests).toEqual([])
    // What an app answers on the device answers as ever.
    expect(await songstress.player.getState()).toMatchObject({ song: { id: 's1' } })
    await songstress.player.pause()
    expect(await songstress.host.info()).toMatchObject({ side: 'client' })
    expect(await songstress.commands.execute('mine')).toBe('ran')
    expect(await songstress.settings.get('look')).toBe('dark')
    await host.reconnect()
    expect((await songstress.library.listSongs()).items).toEqual([SONG])
    expect(await songstress.settings.get('region')).toBe('eu')
    expect(await songstress.net.fetch('https://example.com/a')).toMatchObject({ status: 200, body: 'ok' })
  })

  it('tells onConnectionChange as the reach changes: false when it goes, true when it comes back, before what waited is sent', async () => {
    const host = app({ manifest: { ...STORAGE, hooks: { client: ['onConnectionChange'] } } })
    const heard: unknown[] = []
    songstress.hooks.onConnectionChange((online) => void heard.push(online))
    await host.setStored('prefs', 1, { missed: true })
    await songstress.storage.get('prefs')
    await host.offline()
    await host.offline()
    expect(heard).toEqual([false])
    await songstress.storage.set('prefs', 2)
    songstress.storage.onChange((change) => void heard.push(change.key))
    await host.reconnect()
    expect(heard.slice(0, 3)).toEqual([false, true, 'prefs'])
    heard.length = 0
    // Reached all along: nothing to tell.
    await host.reconnect()
    expect(heard.filter((told) => typeof told === 'boolean')).toEqual([])
  })

  it('is an app’s of 0.1.18 or later: a server entry, or an older app, which keeps no copy, has no offline()', () => {
    expect(() => app({ side: 'server' }).offline()).toThrow(/client/)
    expect(() => app({ versions: { app: '0.1.17' } }).offline()).toThrow(/0\.1\.18/)
  })

  it('changes nothing for code that never goes offline: answers are the server’s, and reconnect() tells any key', async () => {
    const host = app()
    const told = listening()
    expect(await songstress.storage.set('count', 1)).toEqual({ written: true, revision: 1 })
    expect(await songstress.storage.read('count')).toEqual({ value: 1, revision: 1 })
    await host.reconnect()
    expect(told.at(-1)).toEqual({})
  })
})
