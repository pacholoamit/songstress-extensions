import type { MockHost } from 'songstress/testing'
import { afterEach, expect, it, vi } from 'vitest'
import { allBut, clientHost, lessonContext, onServer, PHONE, standIn } from '../../kit/testing'
import { showsDone, wordsOf } from '../../kit/tree'
import { WORDS } from '../../kit/words'
import { walk } from '../../kit/walk'
import { lesson } from './lesson'

// The lesson walked as a person takes it. The members are read on the
// server: the reads are run on a mock server, and in the app a stand-in keeps
// what the server's did.

let host: MockHost | undefined

afterEach(() => host?.remove())

const MEMBERS = [
  { id: 'member', name: 'Pat' },
  { id: 'u2', name: 'Reyna' },
]
/** The mock server's members. */
const ON_THE_SERVER = { library: { users: MEMBERS } }

async function lessonPage(recorded: Awaited<ReturnType<typeof onServer>>, client = lessonContext('users'), options: Parameters<typeof clientHost>[0] = {}) {
  const app = clientHost(options)
  host = app
  vi.resetModules()
  await import('../../client')
  standIn(app, 'users-read', 'lesson/users', recorded)
  return { app, page: await app.mount('page', 'lesson', client) }
}

it('is done once the members were listed, and one asked for by id', async () => {
  vi.resetModules()
  const recorded = await onServer('users-read', 'lesson/users', [{}, { input: { id: 'u2' } }], ON_THE_SERVER)
  expect(recorded.map((run) => run.kept)).toEqual([{ members: MEMBERS }, { members: MEMBERS, asked: 'Reyna' }])
  const { app, page } = await lessonPage(recorded)
  await walk(page, lesson.test.slice(0, 2), { host: app })
  expect(wordsOf(page.tree)).toEqual(expect.arrayContaining(['Pat', 'Reyna']))
  await walk(page, lesson.test.slice(2), { host: app })
  await page.unmount()
})

it('says a member who left is gone, and shows the admin’s callout when refused, on a phone too', async () => {
  vi.resetModules()
  const gone = await onServer('users-read', 'lesson/users', [{ input: { id: 'u9' } }], ON_THE_SERVER)
  expect(gone[0]?.kept).toEqual({ asked: 'No member has that id now' })
  vi.resetModules()
  const refused = await onServer('users-read', 'lesson/users', [{}], { granted: allBut('users.read') })
  expect(refused[0]?.kept).toEqual({ refused: 'users.read' })
  const { app, page } = await lessonPage(refused, lessonContext('users', PHONE), { granted: allBut('users.read') })
  await walk(page, [{ expect: 'text', text: "Your server's admin hasn't allowed this" }, { press: 'List the members' }, { expect: 'text', text: WORDS.notYet }], { host: app })
  expect(showsDone(page.tree)).toBe(false)
  await page.unmount()
})
