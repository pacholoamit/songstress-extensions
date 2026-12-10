import { songstress } from 'songstress/server'
import { createMockHost, type MockHost } from 'songstress/testing'
import { afterEach, expect, it, vi } from 'vitest'
import manifest from '../../songstress.json'
import { isOwnKey } from './guards'
import { clientHost, lessonContext, PHONE } from './testing'
import { liveWordsOf } from './tree'
import { walk } from './walk'

// A register the admin did not grant throws at once in Songstress's sandbox,
// and the server entry is one script: whereGranted leaves the register out,
// so every other lesson's server code still runs, and the lesson that needs
// it says on its page that the admin has not allowed it. On the mock, a
// permission the manifest does not ask for is refused as one nobody granted.

let host: MockHost | undefined

afterEach(() => host?.remove())

/** The server entry where the admin refused `permission`. */
async function serverWithout(permission: keyof typeof manifest.permissions) {
  const { [permission]: _refused, ...permissions } = manifest.permissions
  host = createMockHost({ manifest: { ...manifest, permissions }, side: 'server' })
  vi.resetModules()
  await import('../server')
  return host
}

const REFUSED = [
  { permission: 'providers', lesson: 'provider-search', member: 'providers.search.register', id: 'playground' },
  { permission: 'jobs', lesson: 'jobs', member: 'jobs.register', id: 'jobs-practice' },
  { permission: 'routes', lesson: 'routes', member: 'routes.register', id: 'hello' },
] as const

it.each(REFUSED)('runs every other lesson’s server code where the admin refused $permission', async ({ permission, member, id }) => {
  const server = await serverWithout(permission)
  expect(() => server.registered(member, id)).toThrow()
  // The first lesson's command in the entry, and the last lesson's.
  expect(server.registered('commands.register', 'debugging-write')).toBeTypeOf('function')
  expect(server.registered('commands.register', 'mock-host-greet')).toBeTypeOf('function')
  expect((await server.run('grants-refused', undefined))?.value).toEqual([permission])
})

it('refuses nothing where the admin granted everything', async () => {
  const server = createMockHost({ manifest, side: 'server' })
  host = server
  vi.resetModules()
  await import('../server')
  expect((await server.run('grants-refused', undefined))?.value).toEqual([])
})

it.each(REFUSED)('says on the $lesson page that the admin has not allowed $permission', async ({ permission, lesson }) => {
  const refused = (await (await serverWithout(permission)).run('grants-refused', undefined))?.value
  host?.remove()
  const app = clientHost()
  host = app
  vi.resetModules()
  await import('../client')
  // The server's answer, in the app: the command's stand-in.
  songstress.commands.register('grants-refused', () => ({ value: refused }))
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
