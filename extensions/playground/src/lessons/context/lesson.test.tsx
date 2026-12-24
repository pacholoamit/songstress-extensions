import type { JsonValue } from 'songstress/client'
import { songstress } from 'songstress/server'
import type { MockHost } from 'songstress/testing'
import { afterEach, expect, it, vi } from 'vitest'
import { clientHost, lessonContext, PHONE, serverHost } from '../../kit/testing'
import { showsDone, wordsOf } from '../../kit/tree'
import { walk } from '../../kit/walk'
import { refusals } from './example'
import { lesson } from './lesson'

// The lesson walked as a person takes it. The switch sets the key in the
// app's own layer, which the mock host keeps as an app does; the practice
// page is the server's, opened on a mock server, and what its renderer kept
// reaches the lesson page as a write of server code's does.

let host: MockHost | undefined

afterEach(() => host?.remove())

const SWITCH = 4
const OPEN = 5

async function lessonPage(client = lessonContext('context')) {
  host = clientHost()
  vi.resetModules()
  await import('../../client')
  return host.mount('page', 'lesson', client)
}

it('reads conditions as every app does: a key it does not know is refused', () => {
  expect(refusals("ctx.practice && platform != 'ios'")).toEqual([])
  expect(refusals('admin || (playing && views) || !clientCode')).toEqual([])
  expect(refusals('ctx.practise')).toEqual(['WHEN_KEY_UNKNOWN'])
  expect(refusals("platform == 'windows'")).toEqual(['WHEN_KEY_UNKNOWN'])
  expect(refusals('playing &&')).toEqual(['WHEN_INVALID'])
})

it('draws the practice page, and keeps that it was drawn', async () => {
  vi.resetModules()
  host = await serverHost()
  const page = await host.mount('page', 'practice', { client: PHONE })
  expect(wordsOf(page.tree)).toContain('Shown by a condition')
  expect(await page.press('Back to the lesson')).toEqual({ type: 'navigate', to: { page: 'lesson', params: { lesson: 'context' } } })
  expect(await songstress.storage.get<JsonValue>('lesson/context', { userId: 'member' })).toEqual({ platform: 'ios' })
})

it('is done once a condition was refused then taken, and the entry it shows was opened', async () => {
  const page = await lessonPage()
  await walk(page, lesson.test.slice(0, SWITCH + 1), { host })
  expect((host as MockHost).surface().context).toEqual({ practice: true })
  expect(showsDone(page.tree)).toBe(false)
  // The entry opens the server's page: what its renderer kept reaches the lesson.
  await (host as MockHost).setStored('lesson/context', { platform: 'web' })
  await walk(page, lesson.test.slice(OPEN + 2), { host })
  await walk(page, [{ change: 'Show the practice entry', to: false }], { host })
  expect((host as MockHost).surface().context).toEqual({})
  await page.unmount()
})

it('is not done by a condition taken without one refused first, on a phone too', async () => {
  const page = await lessonPage(lessonContext('context', PHONE))
  await walk(page, [{ type: 'A condition', text: 'playing' }, { expect: 'text', text: 'The validator takes it' }])
  expect(showsDone(page.tree)).toBe(false)
  await page.unmount()
})
