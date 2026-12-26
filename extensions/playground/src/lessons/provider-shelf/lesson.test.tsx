import type { MockHost } from 'songstress/testing'
import { afterEach, expect, it, vi } from 'vitest'
import { allBut, clientHost, lessonContext, PHONE } from '../../kit/testing'
import { showsDone } from '../../kit/tree'
import { walk } from '../../kit/walk'
import { lesson } from './lesson'

// The lesson walked as a person takes it: a press of an album's card, then of
// an artist's, each opening Songstress's own page of it. That the source finds
// what they open is the shown test's (shelf.test.tsx), and the guide's walk's.

let host: MockHost | undefined

afterEach(() => host?.remove())

async function lessonPage(client = lessonContext('provider-shelf'), options: Parameters<typeof clientHost>[0] = {}) {
  const app = clientHost(options)
  host = app
  vi.resetModules()
  await import('../../client')
  return { app, page: await app.mount('page', 'lesson', client) }
}

it.each([['the web app', undefined], ['a phone', PHONE]] as const)('is done once an album and an artist were opened, in %s', async (_app, client) => {
  const { app, page } = await lessonPage(client && lessonContext('provider-shelf', client))
  await walk(page, lesson.test.slice(0, 1), { host: app })
  expect(showsDone(page.tree)).toBe(false)
  await walk(page, lesson.test.slice(1), { host: app })
  expect(app.navigated).toEqual([
    { catalog: 'album', source: 'playground', id: 'scales' },
    { catalog: 'artist', source: 'playground', id: 'club' },
  ])
  await page.unmount()
})

it('says so while the admin has not allowed its sources, as the page a card opens does', async () => {
  const { app, page } = await lessonPage(undefined, { granted: allBut('providers') })
  await walk(page, [{ expect: 'text', text: "Your server's admin hasn't allowed this" }], { host: app })
  await page.unmount()
})
