import type { MockHost } from 'songstress/testing'
import { afterEach, expect, it, vi } from 'vitest'
import { runsHere } from '../../kit/catalog'
import { clientHost, lessonContext, MAC, onServer, PHONE, serverHost, WEB } from '../../kit/testing'
import { showsDone, wordsOf } from '../../kit/tree'
import { walk } from '../../kit/walk'
import { LESSONS } from '../index'
import { lesson } from './lesson'

// The lesson walked as a person takes it. The overlay is the server's: it is
// mounted on a mock server, and its Done's command runs there, from the
// button and from the name chip's menu; what the command kept reaches the
// lesson page as a write of server code's does. Code's word on showing it is
// kept in the app's own layer.

let host: MockHost | undefined

afterEach(() => host?.remove())

const SONG = { id: 's1', title: 'Purple Rain', artist: 'Prince' }

it('draws at its size for the song playing, and keeps where it was finished from', async () => {
  vi.resetModules()
  host = await serverHost()
  const overlay = await host.mount('overlay', 'practice', { song: SONG })
  expect(wordsOf(overlay.tree)).toEqual(['280 by 140', 'Playing Purple Rain', 'Done'])
  host.remove()
  vi.resetModules()
  const runs = await onServer('overlays-done', 'lesson/overlays', [
    { context: { source: 'action' } },
    { context: { source: 'action' } },
    { context: { source: 'menu', location: 'overlay/menu' } },
  ])
  expect(runs.map((run) => run.kept)).toEqual([{ from: ['action'] }, { from: ['action'] }, { from: ['action', 'menu'] }])
  expect(runs[2]?.outcome).toEqual({ action: { type: 'toast', message: 'Practice done' } })
})

it('is done once finished from both, and hidden then shown from code', async () => {
  const app = clientHost()
  host = app
  vi.resetModules()
  await import('../../client')
  const page = await app.mount('page', 'lesson', lessonContext('overlays'))
  await walk(page, lesson.test.slice(0, 1), { host: app })
  expect(app.surface().context).toEqual({ overlay: true })
  await app.setStored('lesson/overlays', { from: ['action'] })
  await walk(page, lesson.test.slice(1, 2), { host: app })
  await app.setStored('lesson/overlays', { from: ['action', 'menu'] })
  await walk(page, lesson.test.slice(2, 4), { host: app })
  expect(app.surface().overlays).toEqual({ practice: false })
  expect(showsDone(page.tree)).toBe(false)
  await walk(page, lesson.test.slice(4), { host: app })
  expect(app.surface().overlays).toEqual({ practice: true })
  await page.unmount()
})

it('runs where an app draws overlays, and says where it does elsewhere', async () => {
  const found = LESSONS.find((each) => each.id === 'overlays')
  if (!found) throw new Error('The Overlays lesson is not listed')
  expect([WEB, MAC, PHONE].map((client) => runsHere(found, client))).toEqual([true, true, false])
  host = clientHost()
  vi.resetModules()
  await import('../../client')
  const page = await host.mount('page', 'lesson', lessonContext('overlays', PHONE))
  expect(wordsOf(page.tree)).toContain('Overlays draw on the web and desktop apps')
  expect(wordsOf(page.tree)).not.toContain('Turn on the practice overlay')
  await page.unmount()
})
