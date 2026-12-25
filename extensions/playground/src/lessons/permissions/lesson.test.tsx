import { type PermissionName, songstress } from 'songstress/client'
import { PERMISSIONS } from 'songstress/manifest'
import { createMockHost, type MockHost } from 'songstress/testing'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { clientHost, lessonContext } from '../../kit/testing'
import { named, nodesOf, showsDone } from '../../kit/tree'
import { walk } from '../../kit/walk'
import { whoOf } from './example'
import { lesson } from './lesson'

// The lesson walked as a person takes it, on a mock app.

let host: MockHost

beforeEach(async () => {
  host = clientHost()
  vi.resetModules()
  await import('../../client')
})

afterEach(() => host.remove())

it('is done once a call of each kind of grant is found', async () => {
  const page = await host.mount('page', 'lesson', lessonContext('permissions'))
  await walk(page, lesson.test, { host })
  await page.unmount()
})

it('says what a call needs and who allows it, on either side', async () => {
  const page = await host.mount('page', 'lesson', lessonContext('permissions'))
  await page.change('A call', 'hooks.onPlay')
  expect(named(page.tree, 'hooks.onPlay')?.subtitle).toBe('Needs listening.read: each member says yes, for themselves')
  await page.change('Side', 'server')
  await page.change('A call', 'jobs.start')
  expect(named(page.tree, 'jobs.start')?.subtitle).toBe('Needs jobs: your server’s admin allows it')
  await page.change('A call', 'queue.add')
  const empty = nodesOf(page.tree).find((node) => node.type === 'list' && node.empty)?.empty
  expect(empty).toEqual({ title: 'No server call holds “queue.add”' })
  await page.change('A call', 'storage.set')
  await page.press('storage.set')
  expect(showsDone(page.tree)).toBe(false)
  await page.unmount()
})

it('names as each member’s own what Songstress leaves to them, and nothing else', async () => {
  host.remove()
  const permissions = Object.fromEntries(PERMISSIONS.map((name) => [name, { reason: 'A reason.', ...(name === 'network' ? { hosts: ['example.com'] } : {}) }]))
  host = createMockHost({ side: 'client', manifest: { permissions } })
  host.setGranted([], { userId: 'member' })
  const stands = await songstress.host.permissions()
  expect(PERMISSIONS.filter((name) => whoOf(name) === 'member').sort()).toEqual(PERMISSIONS.filter((name) => stands[name] === 'ask-member').sort())
})

it('lists what Playground asks for with the reason the member read', async () => {
  const manifest = (await import('../../../songstress.json')).default
  const page = await host.mount('page', 'lesson', lessonContext('permissions'))
  expect(named(page.tree, 'asks-storage')?.subtitle).toBe(manifest.permissions.storage.reason)
  await page.unmount()
})

it('says where each permission stands for the member, as host.permissions answers', async () => {
  const manifest = (await import('../../../songstress.json')).default
  const asked = Object.keys(manifest.permissions) as PermissionName[]
  // The admin left jobs off, and the member has said yes to nothing of their own.
  host.setGranted(asked.filter((name) => name !== 'jobs'))
  host.setGranted([], { userId: 'member' })
  vi.resetModules()
  await import('../../client')
  const page = await host.mount('page', 'lesson', lessonContext('permissions'))
  const badge = (name: string) => (named(page.tree, `asks-${name}`)?.trailing as { text?: string } | undefined)?.text
  await page.until(() => badge('storage') !== undefined)
  expect([badge('storage'), badge('jobs')]).toEqual(['Allowed', 'Waits for your admin'])
  expect([badge('listening.read'), badge('player.control')]).toEqual(['Waits for your yes', 'Waits for your yes'])
  expect(await page.press('Open Privacy')).toEqual({ type: 'navigate', to: { extension: 'privacy' } })
  await page.unmount()
})
