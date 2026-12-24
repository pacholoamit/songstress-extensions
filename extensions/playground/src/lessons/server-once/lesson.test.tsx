import type { ClientInfo, JsonValue } from 'songstress/client'
import { songstress } from 'songstress/server'
import type { MockHost } from 'songstress/testing'
import { afterEach, expect, it, vi } from 'vitest'
import { clientHost, GUIDE_APPS, lessonContext, serverHost, STORE } from '../../kit/testing'
import { liveWordsOf, named, showsDone } from '../../kit/tree'
import { walk } from '../../kit/walk'
import { lesson } from './lesson'

// The lesson walked as a person takes it. The switch is on a server page: its
// steps are taken on that page on a mock server, each change running the
// command as the app runs an action, and what the command kept after each
// reaches the lesson page as a write of server code's does.

let host: MockHost | undefined

afterEach(() => host?.remove())

const OPEN = 0
const LAST_FLIP = 2

/** The server's page walked through its flips in an app: what the command kept after each, and the page drawn last. */
async function flippedOnTheServer(client: ClientInfo = STORE) {
  vi.resetModules()
  host = await serverHost()
  const page = await host.mount('page', 'server-once', { params: {}, client })
  const kept: (JsonValue | undefined)[] = []
  for (const step of lesson.test.slice(OPEN + 1, LAST_FLIP + 1)) {
    await walk(page, [step], { host })
    kept.push(await songstress.storage.get<JsonValue>('lesson/server-once', { userId: 'member' }))
  }
  const words = liveWordsOf(page.tree)
  const loud = named(page.tree, 'Loud, on the server')?.value
  const { renders } = page
  host.remove()
  return { kept, words, loud, renders }
}

it.each(GUIDE_APPS)('runs the command with each value chosen, and draws the page again with what it kept, in %s', async (_app, client) => {
  const { kept, words, loud, renders } = await flippedOnTheServer(client)
  expect(kept).toEqual([{ value: true, runs: 1 }, { value: false, runs: 2 }])
  expect(words).toContain('Runs of the command: 2')
  expect(loud).toBe(false)
  // Shown, then once a flip: by the app, or, in an older app, as the command told it.
  expect(renders).toBe(3)
})

it('answers nothing: the app draws the page again once the command ends', async () => {
  vi.resetModules()
  host = await serverHost()
  expect(await host.run('server-once-switch', { value: true }, { source: 'action' })).toBeUndefined()
})

it('is done once the page was opened and the command ran with both values', async () => {
  const { kept } = await flippedOnTheServer()
  const app = clientHost()
  host = app
  vi.resetModules()
  await import('../../client')
  const page = await app.mount('page', 'lesson', lessonContext('server-once'))
  await walk(page, [{ expect: 'text', text: 'The command has not run yet' }])
  expect(await page.press('Open the server’s page')).toEqual({ type: 'navigate', to: { page: 'server-once' }, present: 'sheet' })
  await app.setStored('lesson/server-once', kept[0])
  await walk(page, [{ expect: 'text', text: 'Runs of the command: 1, the last with true' }])
  expect(showsDone(page.tree)).toBe(false)
  await app.setStored('lesson/server-once', kept[1])
  await walk(page, lesson.test.slice(LAST_FLIP + 1), { host: app })
  await page.unmount()
})
