import { API_PERMISSIONS, type PermissionName } from 'songstress'
import { songstress } from 'songstress/client'
import { createMockHost, type MockHost } from 'songstress/testing'
import { afterEach, expect, it, vi } from 'vitest'
import manifest from '../../songstress.json'
import { isOwnKey } from './guards'
import { allBut, ASKED, clientHost, lessonContext, PHONE } from './testing'
import { liveWordsOf } from './tree'
import { walk } from './walk'

// A register whose permission the admin has not granted registers nothing in
// Songstress's sandbox (API 0.1.17), and the rest of the server entry runs.
// Once the admin grants it, the entry starts again and the register lands. A
// lesson that needs it says so on its page, from host.permissions(). Each of
// the manifest's permissions in turn, left out of the admin's grants.

let host: MockHost | undefined

afterEach(() => host?.remove())

/** The server entry where the admin did not grant `permission`: it must load. */
async function serverWithout(permission: PermissionName) {
  host = createMockHost({ manifest, side: 'server', granted: allBut(permission) })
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

it.each(ASKED)('loads the server entry with %s not granted, registers all that does not need it, and the rest once granted', async (permission) => {
  const server = await serverWithout(permission)
  for (const { member, id } of REGISTERED) {
    const where = `${member} ${id ?? ''}`
    if (needOf(member) === permission) expect(() => server.registered(member, id), where).toThrow()
    else expect(() => server.registered(member, id), where).not.toThrow()
  }
  server.setGranted(ASKED)
  vi.resetModules()
  await import('../server')
  for (const { member, id } of REGISTERED) expect(() => server.registered(member, id), `${member} ${id ?? ''}`).not.toThrow()
})

/** The client entry started in the app, with the server's commands there, answering nothing. */
async function clientWithServer() {
  vi.resetModules()
  await import('../client')
  for (const { id } of onServer(contributes.commands)) songstress.commands.register(id, () => undefined)
}

/** Each lesson whose server code needs a grant of the admin's, by the permission it needs. */
const NEEDING: readonly { permission: keyof typeof manifest.permissions; lesson: string }[] = [
  ...['provider-search', 'provider-lyrics', 'provider-metadata', 'provider-scrobble', 'provider-play'].map((lesson) => ({ permission: 'providers' as const, lesson })),
  { permission: 'jobs', lesson: 'jobs' },
  { permission: 'routes', lesson: 'routes' },
  { permission: 'listening.read', lesson: 'server-hooks' },
  { permission: 'library.read', lesson: 'server-hooks' },
  { permission: 'users.read', lesson: 'server-hooks' },
  { permission: 'secrets', lesson: 'sign-in' },
]

it.each(NEEDING)('says on the $lesson page that the admin has not allowed $permission, and nothing once allowed', async ({ permission, lesson }) => {
  const app = clientHost({ granted: allBut(permission) })
  host = app
  await clientWithServer()
  const page = await app.mount('page', 'lesson', lessonContext(lesson, PHONE))
  await walk(page, [{ expect: 'text', text: "Your server's admin hasn't allowed this" }])
  expect(liveWordsOf(page.tree)).toContain(`${manifest.permissions[permission].reason} An admin allows it in Manage ▸ Extensions ▸ Playground.`)
  await page.unmount()
  app.setGranted(ASKED)
  await clientWithServer()
  const again = await app.mount('page', 'lesson', lessonContext(lesson, PHONE))
  await walk(again, [{ expect: 'text', text: 'Try it' }])
  await vi.waitFor(() => expect(liveWordsOf(again.tree)).not.toContain("Your server's admin hasn't allowed this"))
  await again.unmount()
})

it('picks only a table’s own entries, never one every object inherits', () => {
  const table = { make: 1 }
  expect(isOwnKey(table, 'make')).toBe(true)
  for (const name of ['constructor', '__proto__', 'toString', 'hasOwnProperty']) expect(isOwnKey(table, name)).toBe(false)
})
