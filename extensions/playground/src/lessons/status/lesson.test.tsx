import type { MockHost } from 'songstress/testing'
import { afterEach, expect, it, vi } from 'vitest'
import { clientHost, lessonContext, onServer, PHONE, serverHost } from '../../kit/testing'
import { showsDone, wordsOf } from '../../kit/tree'
import { walk } from '../../kit/walk'
import { lesson } from './lesson'

// The lesson walked as a person takes it. The item is the server's: it is
// mounted on a mock server for the song playing, and its tap's command runs
// there; what the command kept reaches the lesson page as a write of server
// code's does. A status set from code is kept in the app's own layer.

let host: MockHost | undefined

afterEach(() => host?.remove())

const SONG = { id: 's1', title: 'Purple Rain', artist: 'Prince' }

it('draws for the song playing, and a tap keeps what it was told', async () => {
  vi.resetModules()
  host = await serverHost()
  const item = await host.mount('status', 'practice', { song: SONG })
  expect(item.tree).toEqual({
    text: 'Practice', icon: 'sparkles', tone: 'info', tooltip: 'Told the song Purple Rain',
    action: { type: 'invoke', command: 'status-tap', input: { song: 'Purple Rain' } },
  })
  const quiet = await host.mount('status', 'practice')
  expect(quiet.tree).toMatchObject({ tooltip: 'Told no song' })
  host.remove()
  vi.resetModules()
  const [tap] = await onServer('status-tap', 'lesson/status', [{ input: { song: 'Purple Rain' }, context: { source: 'action' } }])
  expect(tap?.outcome).toEqual({ action: { type: 'navigate', to: { page: 'lesson', params: { lesson: 'status' } } } })
  expect(tap?.kept).toEqual({ song: 'Purple Rain' })
})

it('is done once tapped, set from code and handed back', async () => {
  const app = clientHost()
  host = app
  vi.resetModules()
  await import('../../client')
  const page = await app.mount('page', 'lesson', lessonContext('status'))
  await walk(page, lesson.test.slice(0, 1), { host: app })
  expect(app.surface().context).toEqual({ status: true })
  await app.setStored('lesson/status', { song: 'Purple Rain' })
  await walk(page, lesson.test.slice(1, 3), { host: app })
  expect(app.surface().status).toEqual({ practice: { text: 'Set from code', icon: 'check', tone: 'success' } })
  expect(showsDone(page.tree)).toBe(false)
  await walk(page, lesson.test.slice(3), { host: app })
  expect(app.surface().status).toEqual({})
  await page.unmount()
})

it('is not done by a hand back before any set', async () => {
  const app = clientHost()
  host = app
  vi.resetModules()
  await import('../../client')
  const page = await app.mount('page', 'lesson', lessonContext('status'))
  await app.setStored('lesson/status', { song: 'none' })
  await walk(page, [{ expect: 'text', text: 'Tapped, told no song' }, { press: 'Hand it back' }, { press: 'Set it from code' }], { host: app })
  expect(showsDone(page.tree)).toBe(false)
  await page.unmount()
})

it('says where it can be done on a phone, whose player draws no status item', async () => {
  const app = clientHost()
  host = app
  vi.resetModules()
  await import('../../client')
  const page = await app.mount('page', 'lesson', lessonContext('status', PHONE))
  const words = wordsOf(page.tree)
  expect(words).toContain('Status items draw on the web and desktop apps')
  expect(words).not.toContain('Hand it back')
  await page.unmount()
})
