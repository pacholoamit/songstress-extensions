import { songstress as inTheApp } from 'songstress/client'
import { songstress } from 'songstress/server'
import type { MockHost } from 'songstress/testing'
import { afterEach, expect, it, vi } from 'vitest'
import { clientHost, lessonContext, serverHost } from '../../kit/testing'
import { showsDone } from '../../kit/tree'
import { walk } from '../../kit/walk'
import { lesson } from './lesson'

// The lesson walked as a person takes it. Its two commands run on the server:
// they are run on a mock server, and in the app stand-ins do the same to the
// part client code reads.

let host: MockHost | undefined

afterEach(() => host?.remove())

const member = { userId: 'member' }

it('counts two additions made at once, each written on the revision it read', async () => {
  vi.resetModules()
  host = await serverHost()
  const server = host
  await songstress.storage.set('sandbox/count', 5, member)
  await Promise.all([1, 2].map(() => server.run('storage-add')))
  expect(await songstress.storage.get('sandbox/count', member)).toBe(7)
})

it('forgets the member’s sandbox keys, and nothing else', async () => {
  vi.resetModules()
  host = await serverHost()
  await songstress.storage.set('sandbox/line', 'A line', member)
  await songstress.storage.set('sandbox/count', 2, member)
  await songstress.storage.set('lesson/stored', { text: 'Mine' }, member)
  await host.run('storage-forget')
  expect(await songstress.storage.keys('', member)).toEqual(['lesson/stored'])
})

/** The lesson page in an app, its commands standing in on the part client code reads. */
async function lessonPage() {
  host = clientHost()
  vi.resetModules()
  await import('../../client')
  inTheApp.commands.register('storage-add', async () => {
    for (;;) {
      const was = await inTheApp.storage.read<number>('sandbox/count')
      const kept = await inTheApp.storage.set('sandbox/count', (was.value ?? 0) + 1, { ifRevision: was.revision })
      if (kept?.written !== false) return
    }
  })
  return host.mount('page', 'lesson', lessonContext('storage'))
}

it('is done once a line was kept, a write on an old revision refused, and the count exact', async () => {
  const page = await lessonPage()
  await walk(page, lesson.test, { host })
  await page.unmount()
})

it('is not done by writes that were all kept', async () => {
  const page = await lessonPage()
  await walk(page, lesson.test.slice(0, 5), { host })
  expect(showsDone(page.tree)).toBe(false)
  await page.unmount()
})
