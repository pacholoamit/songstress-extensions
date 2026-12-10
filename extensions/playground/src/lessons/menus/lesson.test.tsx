import type { MockHost } from 'songstress/testing'
import { afterEach, expect, it, vi } from 'vitest'
import { clientHost, lessonContext, onServer, PHONE, standIn } from '../../kit/testing'
import { showsDone, wordsOf } from '../../kit/tree'
import { walk } from '../../kit/walk'
import { lesson } from './lesson'

// The lesson walked as a person takes it. The items' commands run on the
// server: each run is made on a mock server, with what its menu hands over,
// and in the app a stand-in answers as the server's did and keeps what it
// kept, as a write of server code's reaches the page.

let host: MockHost | undefined

afterEach(() => host?.remove())

const SONG = { id: 's1', title: 'Purple Rain', artist: 'Prince' }
const ALBUM = { id: 'a1', name: 'Lemonade', artist: 'Beyoncé' }

const fromMenus = () =>
  onServer('menus-try', 'lesson/menus', [
    { input: SONG, context: { source: 'menu', location: 'song/context' } },
    { input: ALBUM, context: { source: 'menu', location: 'album/context' } },
  ])

it('runs with what the menu was opened on, and keeps where from', async () => {
  vi.resetModules()
  const [song, album] = await fromMenus()
  expect(song?.outcome).toEqual({ action: { type: 'toast', message: 'From song/context: Purple Rain' } })
  expect(album?.outcome).toEqual({ action: { type: 'toast', message: 'From album/context: Lemonade' } })
  expect(album?.kept).toEqual({ places: ['song/context', 'album/context'], last: 'Lemonade' })
})

it('runs with nothing when its menu was opened on nothing', async () => {
  vi.resetModules()
  const [player] = await onServer('menus-try', 'lesson/menus', [{ context: { source: 'menu', location: 'player/actions' } }])
  expect(player?.outcome).toEqual({ action: { type: 'toast', message: 'From player/actions: nothing' } })
  expect(player?.kept).toEqual({ places: ['player/actions'], last: 'nothing' })
})

it('is done once the practice items ran from two kinds of menu', async () => {
  vi.resetModules()
  const recorded = await fromMenus()
  const app = clientHost()
  host = app
  vi.resetModules()
  await import('../../client')
  standIn(app, 'menus-try', 'lesson/menus', recorded)
  const page = await app.mount('page', 'lesson', lessonContext('menus'))
  await walk(page, lesson.test.slice(0, 3), { host: app })
  expect(app.surface().context).toEqual({ menus: true })
  expect(showsDone(page.tree)).toBe(false)
  await walk(page, lesson.test.slice(3), { host: app })
  await page.unmount()
})

it('lists the eleven places, on a phone too', async () => {
  host = clientHost()
  vi.resetModules()
  await import('../../client')
  const page = await host.mount('page', 'lesson', lessonContext('menus', PHONE))
  const words = wordsOf(page.tree)
  for (const place of ['song/context', 'overlay/menu', 'settings/actions', 'sidebar']) expect(words).toContain(place)
  expect(words.filter((word) => word === 'Playground’s item is here')).toHaveLength(5)
  await walk(page, [{ expect: 'text', text: 'No practice item has run yet' }])
  await page.unmount()
})
