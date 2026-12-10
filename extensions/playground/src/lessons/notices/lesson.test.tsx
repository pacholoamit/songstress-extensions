import type { Action, JsonValue } from 'songstress/client'
import { songstress } from 'songstress/server'
import type { MockHost } from 'songstress/testing'
import { afterEach, expect, it, vi } from 'vitest'
import { clientHost, lessonContext, PHONE, serverHost } from '../../kit/testing'
import { showsDone } from '../../kit/tree'
import { walk } from '../../kit/walk'
import { lesson } from './lesson'

// The lesson walked as a person takes it. The notice's first button runs a
// server command: it is run on a mock server as the app runs a button's
// action, and in the app a stand-in answers and keeps what it did, as a write
// of server code's reaches the page. A notice's buttons are the app's, not
// the page's: the walk presses one of the notice the last press sent.

let host: MockHost | undefined

afterEach(() => host?.remove())

const SEND = 1
const ANSWER = 2

/** The notice's button run on the server: what it answered and kept. */
async function answeredOnTheServer(action: Action) {
  if (action.type !== 'invoke') throw new Error(`The button does ${action.type}`)
  vi.resetModules()
  host = await serverHost()
  const outcome = await host.run(action.command, action.input, { source: 'action' })
  const kept = await songstress.storage.get<JsonValue>('lesson/notices', { userId: 'member' })
  host.remove()
  return { outcome, kept }
}

async function lessonPage(client = lessonContext('notices')) {
  host = clientHost()
  vi.resetModules()
  await import('../../client')
  return host.mount('page', 'lesson', client)
}

it('sends a notice of the tone chosen, with two buttons, each an action', async () => {
  const page = await lessonPage()
  await walk(page, lesson.test.slice(0, SEND))
  const notice = await page.press('Send a notice')
  expect(notice).toMatchObject({ type: 'notify', tone: 'success', title: 'A notice from Playground' })
  expect(notice?.type === 'notify' && notice.buttons?.map((button) => button.action.type)).toEqual(['invoke', 'openUrl'])
  expect(await page.press('Toast')).toEqual({ type: 'toast', message: 'A toast goes by itself' })
  expect(await page.press('Copy a line')).toEqual({ type: 'copy', text: 'songstress.ui.notify' })
  expect(await page.press('Share')).toMatchObject({ type: 'share', url: 'https://songstress.app/docs/develop' })
  await page.unmount()
})

it('keeps the answer on the server, and says so', async () => {
  const { outcome, kept } = await answeredOnTheServer({ type: 'invoke', command: 'notices-answer', input: { tone: 'warning' } })
  expect(outcome).toEqual({ action: { type: 'toast', message: 'Answered' } })
  expect(kept).toEqual({ tone: 'warning', source: 'action' })
})

it('is done once a notice was answered and code told one', async () => {
  const { kept } = await answeredOnTheServer({ type: 'invoke', command: 'notices-answer', input: { tone: 'success' } })
  const page = await lessonPage()
  const app = host as MockHost
  // In the app the button's command is the server's: it answers and keeps what the server's did.
  songstress.commands.register('notices-answer', async () => {
    await app.setStored('lesson/notices', kept)
    return { action: { type: 'toast', message: 'Answered' } }
  })
  await walk(page, [{ expect: 'text', text: 'No notice answered yet' }, ...lesson.test.slice(0, ANSWER + 2)], { host: app })
  expect(showsDone(page.tree)).toBe(false)
  await walk(page, lesson.test.slice(ANSWER + 2), { host: app })
  expect(app.calls.filter((call) => call.member === 'ui.notify').map((call) => call.args[0])).toEqual([
    { tone: 'success', title: 'Told by code', message: 'ui.notify shows it in this app.' },
  ])
  await page.unmount()
})

it('reads the same on a phone', async () => {
  const page = await lessonPage(lessonContext('notices', PHONE))
  await walk(page, [{ press: 'Tell me from code' }, { expect: 'text', text: 'No notice answered yet' }])
  await page.unmount()
})
