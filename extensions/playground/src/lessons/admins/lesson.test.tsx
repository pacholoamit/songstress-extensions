import type { MockHost } from 'songstress/testing'
import { afterEach, expect, it, vi } from 'vitest'
import { clientHost, lessonContext, onServer, PHONE, standIn } from '../../kit/testing'
import { liveWordsOf, showsDone } from '../../kit/tree'
import { walk } from '../../kit/walk'
import { lesson } from './lesson'

// The lesson walked as a person takes it: a member, whom Songstress refuses
// the admins' command, and an admin, for whom it runs. The commands run on a
// mock server, and in the app a stand-in answers what they answered; the mock
// app refuses the admins' command by the manifest, as the app does.

let host: MockHost | undefined

afterEach(() => host?.remove())

/** The commands keep nothing: a key no lesson uses. */
const NONE = 'lesson/none'

async function lessonPage(admins: readonly string[], client = lessonContext('admins')) {
  vi.resetModules()
  const any = await onServer('admins-any', NONE, [{}])
  vi.resetModules()
  const only = await onServer('admins-only', NONE, [{}], { admins: ['member'] })
  const app = clientHost({ admins })
  host = app
  vi.resetModules()
  await import('../../client')
  standIn(app, 'admins-any', NONE, any)
  standIn(app, 'admins-only', NONE, only)
  return { app, page: await app.mount('page', 'lesson', client) }
}

it('is done for a member once the admins’ command was refused', async () => {
  const { app, page } = await lessonPage([])
  await walk(page, lesson.test.slice(0, 2), { host: app })
  expect(showsDone(page.tree)).toBe(false)
  await walk(page, lesson.test.slice(2), { host: app })
  expect(liveWordsOf(page.tree).join('\n')).toContain('permission-denied: Only an admin of this server can run “Try an admin’s command”.')
  await page.unmount()
})

it('is done for an admin once it ran, on a phone too', async () => {
  const { app, page } = await lessonPage(['member'], lessonContext('admins', PHONE))
  await walk(page, lesson.test, { host: app })
  expect(liveWordsOf(page.tree)).toContain('It ran: you are an admin of this server')
  await page.unmount()
})

it('is not done while the server is out of reach', async () => {
  const app = clientHost({ answers: { 'commands.execute': () => Promise.reject(Object.assign(new Error('The server did not answer'), { code: 'unavailable' })) } })
  host = app
  vi.resetModules()
  await import('../../client')
  const page = await app.mount('page', 'lesson', lessonContext('admins'))
  await walk(page, [{ press: 'Run the members’ command' }, { press: 'Run the admins’ command' }, { expect: 'text', text: 'unavailable: The server did not answer' }], { host: app })
  expect(showsDone(page.tree)).toBe(false)
  await page.unmount()
})
