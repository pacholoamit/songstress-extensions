import { readFileSync } from 'node:fs'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { HostPermissions, PermissionName } from '../api/index'
import { songstress as client } from '../client'
import { songstress as server } from '../server'
import { createMockHost, type MockHost } from '../testing'
import { MEMBER_GRANTED, permissionStates } from './permissions'

// host.permissions() (API 0.1.17), held to the golden table the server reads too.
interface PermissionCase {
  name: string
  asked: PermissionName[]
  granted: PermissionName[]
  yes: PermissionName[] | null
  answer: HostPermissions
}
const table = JSON.parse(readFileSync(new URL('../../testdata/data/permissions.json', import.meta.url), 'utf8')) as {
  memberGranted: string[]
  cases: PermissionCase[]
}

/** A manifest that asks for `asked`, each with a reason. */
const asking = (asked: readonly string[]) => ({
  id: 'acme.guide',
  permissions: Object.fromEntries(asked.map((name) => [name, { reason: 'To show how.' }])),
})

let host: MockHost | undefined
afterEach(() => host?.remove())

describe('host.permissions (testdata/data/permissions.json)', () => {
  it('names the permissions each member grants for themselves', () => {
    expect([...MEMBER_GRANTED].sort()).toEqual([...table.memberGranted].sort())
  })

  it.each(table.cases)('$name', (c) => {
    const said = c.yes === null ? undefined : (name: string) => (c.yes as string[]).includes(name)
    expect(permissionStates(c.asked, (name) => (c.granted as string[]).includes(name), said)).toEqual(c.answer)
  })

  it.each(table.cases)('the mock host on the server: $name', async (c) => {
    host = createMockHost({ manifest: asking(c.asked), granted: c.granted, library: { yes: { ana: c.yes ?? [] } } })
    expect(await server.host.permissions(c.yes === null ? undefined : { userId: 'ana' })).toEqual(c.answer)
  })

  it.each(table.cases.filter((c) => c.yes !== null))('the mock host in an app, the member signed in: $name', async (c) => {
    host = createMockHost({ side: 'client', manifest: asking(c.asked), granted: c.granted, library: { yes: { member: c.yes ?? [] } } })
    expect(await client.host.permissions()).toEqual(c.answer)
  })
})

describe("the mock host's grants", () => {
  it('grants everything asked when the test names no grants, and a member said yes to everything with no yeses', async () => {
    host = createMockHost({ manifest: asking(['storage', 'listening.read']) })
    expect(await server.host.permissions({ userId: 'ana' })).toEqual({ storage: 'granted', 'listening.read': 'granted' })
  })

  it('asks every permission when it has no manifest', async () => {
    host = createMockHost({ granted: ['storage'] })
    const answer = await server.host.permissions()
    expect([answer.storage, answer['listening.read'], answer['player.control']]).toEqual(['granted', 'ask-admin', 'ask-admin'])
  })

  it('refuses a call, a request and a hook whose permission the admin did not grant', async () => {
    host = createMockHost({ manifest: { ...asking(['storage', 'network', 'listening.read']) }, granted: ['listening.read'] })
    await expect(server.storage.get('k')).rejects.toMatchObject({ code: 'permission-denied' })
    await expect(server.net.fetch('https://example.org/')).rejects.toMatchObject({ code: 'permission-denied' })
    host.remove()
    // A hook's listener is unheard, as the server's engine takes it: it registers nothing, throws nothing and is said
    // once; nothing is ever told it.
    const warned = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    host = createMockHost({ manifest: { ...asking(['listening.read']), hooks: { server: ['onScrobble'] } }, granted: [] })
    expect(typeof server.hooks.onScrobble(() => undefined).dispose).toBe('function')
    expect(warned).toHaveBeenCalledTimes(1)
    warned.mockRestore()
    await expect(host.emit('onScrobble', { id: 's1', title: 'A', artist: 'B' }, { userId: 'ana', playedAt: '2026-12-01T10:00:00Z' })).rejects.toThrow(/has not granted/)
  })

  it('refuses client code that names a member', async () => {
    host = createMockHost({ side: 'client' })
    await expect((client.host.permissions as (user?: unknown) => Promise<unknown>)({ userId: 'ana' })).rejects.toMatchObject({ code: 'invalid' })
  })
})
