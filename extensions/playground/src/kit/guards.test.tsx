import { API_PERMISSIONS } from 'songstress'
import { songstress } from 'songstress/server'
import { createMockHost, type MockHost } from 'songstress/testing'
import { afterEach, expect, it, vi } from 'vitest'
import manifest from '../../songstress.json'
import { isOwnKey } from './guards'
import { clientHost, lessonContext, PHONE } from './testing'
import { liveWordsOf } from './tree'
import { walk } from './walk'

// A register the admin did not grant throws at once in Songstress's sandbox,
// and a throw at the server entry's top level fails its whole load. So every
// register that needs a grant goes through whereGranted: refused, it is left
// out, every lesson that does not need it still registers, and the lesson
// that does says on its page that the admin has not allowed it. On the mock,
// a permission the manifest does not ask for is refused as one nobody granted.

let host: MockHost | undefined

afterEach(() => host?.remove())

type Permission = keyof typeof manifest.permissions

/** The server entry where the admin refused `permission`: it must load. */
async function serverWithout(permission: Permission) {
  const { [permission]: _refused, ...permissions } = manifest.permissions
  host = createMockHost({ manifest: { ...manifest, permissions }, side: 'server' })
  vi.resetModules()
  await import('../server')
  return host
}

/** Everything the manifest says the server entry registers, by the API member that registers it. */
const { contributes } = manifest
const onServer = (items: readonly { id: string; run?: string; render?: string }[]) => items.filter((item) => (item.run ?? item.render) === 'server')
const REGISTERED: readonly { member: string; id?: string }[] = [
  ...onServer(contributes.commands).map(({ id }) => ({ member: 'commands.register', id })),
  ...onServer(contributes.pages).map(({ id }) => ({ member: 'ui.pages.register', id })),
  ...onServer(contributes.panels).map(({ id }) => ({ member: 'ui.panels.register', id })),
  ...onServer(contributes.status).map(({ id }) => ({ member: 'ui.status.register', id })),
  ...onServer(contributes.overlays).map(({ id }) => ({ member: 'ui.overlays.register', id })),
  ...contributes.routes.map(({ id }) => ({ member: 'routes.register', id })),
  ...contributes.jobs.map(({ id }) => ({ member: 'jobs.register', id })),
  ...Object.keys(contributes.providers).map((kind) => ({ member: `providers.${kind}.register`, id: 'playground' })),
  { member: 'signIn.register' },
  ...manifest.hooks.server.map((hook) => ({ member: `hooks.${hook}` })),
]

/** The permission a member's call needs, as the SDK's table says (the host checks grants from it). */
const needOf = (member: string) => API_PERMISSIONS.server[member] ?? null

it('knows the permission of every register it checks', () => {
  for (const { member } of REGISTERED) expect(member in API_PERMISSIONS.server, member).toBe(true)
})

it.each(Object.keys(manifest.permissions) as Permission[])('loads the server entry with %s refused, and registers all that does not need it', async (permission) => {
  const server = await serverWithout(permission)
  for (const { member, id } of REGISTERED) {
    const where = `${member} ${id ?? ''}`
    if (needOf(member) === permission) expect(() => server.registered(member, id), where).toThrow()
    else expect(() => server.registered(member, id), where).not.toThrow()
  }
  const needed = REGISTERED.some(({ member }) => needOf(member) === permission)
  expect((await server.run('grants-refused', undefined))?.value).toEqual(needed ? [permission] : [])
})

it('refuses nothing where the admin granted everything', async () => {
  const server = createMockHost({ manifest, side: 'server' })
  host = server
  vi.resetModules()
  await import('../server')
  expect((await server.run('grants-refused', undefined))?.value).toEqual([])
})

/** Each lesson whose server code a guard leaves out, by the permission it needs. */
const GUARDED: readonly { permission: Permission; lesson: string }[] = [
  ...['provider-search', 'provider-lyrics', 'provider-metadata', 'provider-scrobble', 'provider-play'].map((lesson) => ({ permission: 'providers' as const, lesson })),
  { permission: 'jobs', lesson: 'jobs' },
  { permission: 'routes', lesson: 'routes' },
  { permission: 'listening.read', lesson: 'server-hooks' },
  { permission: 'library.read', lesson: 'server-hooks' },
  { permission: 'users.read', lesson: 'server-hooks' },
  { permission: 'secrets', lesson: 'sign-in' },
]

it.each(GUARDED)('says on the $lesson page that the admin has not allowed $permission', async ({ permission, lesson }) => {
  const refused = (await (await serverWithout(permission)).run('grants-refused', undefined))?.value
  host?.remove()
  const app = clientHost()
  host = app
  vi.resetModules()
  await import('../client')
  // The server in the app: what it refused, and its other commands answering nothing.
  for (const { id } of onServer(contributes.commands)) {
    songstress.commands.register(id, () => (id === 'grants-refused' ? { value: refused } : undefined))
  }
  const page = await app.mount('page', 'lesson', lessonContext(lesson, PHONE))
  await walk(page, [{ expect: 'text', text: "Your server's admin hasn't allowed this" }])
  expect(liveWordsOf(page.tree)).toContain(`${manifest.permissions[permission].reason} An admin allows it in Manage ▸ Extensions ▸ Playground.`)
  await page.unmount()
})

it('picks only a table’s own entries, never one every object inherits', () => {
  const table = { make: 1 }
  expect(isOwnKey(table, 'make')).toBe(true)
  for (const name of ['constructor', '__proto__', 'toString', 'hasOwnProperty']) expect(isOwnKey(table, name)).toBe(false)
})
