import type { MockHost } from 'songstress/testing'
import { afterEach, expect, it, vi } from 'vitest'
import { clientHost, lessonContext, onServer, PHONE, standIn } from '../../kit/testing'
import { named, showsDone } from '../../kit/tree'
import { walk } from '../../kit/walk'
import { lesson } from './lesson'
import { TEST } from './practice'
import { SONGS, secondsOf } from './songs'

// The lesson walked as a person takes it: the slices are done on a mock
// server, and in the app a stand-in keeps what the server's did.

let host: MockHost | undefined

afterEach(() => host?.remove())

/** What `runs` calls of the command kept, each in turn. */
async function slices(runs: number) {
  vi.resetModules()
  return onServer('crashes-work', 'lesson/crashes', Array.from({ length: runs }, () => ({})))
}

async function lessonPage(recorded: Awaited<ReturnType<typeof slices>>, client = lessonContext('crashes')) {
  const app = clientHost()
  host = app
  vi.resetModules()
  await import('../../client')
  standIn(app, 'crashes-work', 'lesson/crashes', recorded)
  return { app, page: await app.mount('page', 'lesson', client) }
}

it('adds up in slices what one go adds up, and nothing past the end', async () => {
  const kept = (await slices(4)).map((run) => run.kept)
  const total = Array.from({ length: SONGS }, (_, song) => secondsOf(song)).reduce((sum, seconds) => sum + seconds, 0)
  expect(kept.map((place) => (place as { songs: number }).songs)).toEqual([300, 600, 900, 900])
  expect(kept.slice(2)).toEqual([{ songs: SONGS, seconds: total }, { songs: SONGS, seconds: total }])
})

it('is done once every slice landed and the test’s command was copied', async () => {
  const { app, page } = await lessonPage(await slices(3))
  await walk(page, lesson.test.slice(0, 7), { host: app })
  expect(showsDone(page.tree)).toBe(false)
  expect(named(page.tree, 'Add up 300 songs')).toMatchObject({ disabled: true })
  expect(await page.press('Copy the test’s command')).toEqual({ type: 'copy', text: TEST })
  await walk(page, [{ expect: 'done' }], { host: app })
  expect(named(page.tree, 'do-1')).toMatchObject({ subtitle: `${SONGS} of ${SONGS}` })
  await page.unmount()
})

it('says how far it came, on a phone too', async () => {
  const { app, page } = await lessonPage(await slices(1), lessonContext('crashes', PHONE))
  await walk(page, lesson.test.slice(0, 3), { host: app })
  expect(named(page.tree, 'do-1')).toMatchObject({ subtitle: `300 of ${SONGS}` })
  await page.unmount()
})
