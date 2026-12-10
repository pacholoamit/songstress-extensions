import { songstress } from 'songstress/server'
import type { MockHost } from 'songstress/testing'
import { afterEach, expect, it, vi } from 'vitest'
import { clientHost, lessonContext, serverHost } from '../../kit/testing'
import { showsDone } from '../../kit/tree'
import { walk } from '../../kit/walk'
import { lesson } from './lesson'

// The lesson walked as a person takes it. The server's command patches one
// field: it is run on a mock server against a note already kept, and in the
// app a stand-in patches the same field, which reaches the page as a write of
// server code's does.

let host: MockHost | undefined

afterEach(() => host?.remove())

const member = { userId: 'member' }

it('changes the server’s field and leaves the member’s note as it was', async () => {
  vi.resetModules()
  host = await serverHost()
  await songstress.storage.set('lesson/stored', { text: 'Mine', edits: 2, server: null }, member)
  await host.run('stored-poke', undefined, { source: 'action' })
  expect(await songstress.storage.get('lesson/stored', member)).toEqual({
    text: 'Mine',
    edits: 2,
    server: expect.stringMatching(/^Written by the server at \d\d:\d\d:\d\d UTC$/),
  })
})

/** The lesson page in an app, the server's command standing in as a patch of its field. */
async function lessonPage() {
  const app = clientHost()
  host = app
  vi.resetModules()
  await import('../../client')
  songstress.commands.register('stored-poke', async () => {
    const was = await songstress.storage.get<object>('lesson/stored')
    await app.setStored('lesson/stored', { ...was, server: 'Written by the server at 10:00:00 UTC' })
  })
  return app.mount('page', 'lesson', lessonContext('stored'))
}

it('is done once a note was kept, the server’s line arrived beside it, and was cleared', async () => {
  const page = await lessonPage()
  await walk(page, lesson.test, { host })
  // Cleared: the field is gone from what is kept, not kept as null.
  expect(await songstress.storage.get('lesson/stored')).toEqual({ text: 'Hello from the test', edits: 1 })
  await page.unmount()
})

it('is not done by a note alone', async () => {
  const page = await lessonPage()
  await walk(page, lesson.test.slice(0, 4), { host })
  expect(showsDone(page.tree)).toBe(false)
  await page.unmount()
})
