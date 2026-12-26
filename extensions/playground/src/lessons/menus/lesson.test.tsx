import type { MockHost } from 'songstress/testing'
import { afterEach, expect, it, vi } from 'vitest'
import { allBut, clientHost, lessonContext, onServer, PHONE, standIn } from '../../kit/testing'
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

/** Each of the nine places Playground's item stands, with what its menu hands over. */
const NINE = [
  ['song/context', SONG],
  ['album/context', ALBUM],
  ['artist/context', { id: 'r1', name: 'Prince' }],
  ['playlist/context', { id: 'p1', name: 'Late night', public: true }],
  ['genre/context', { name: 'Funk' }],
  ['queue/item', SONG],
  ['search/result', SONG],
  ['player/actions', SONG],
  ['sidebar', undefined],
] as const

const fromMenus = () =>
  onServer('menus-try', 'lesson/menus', [
    { input: SONG, context: { source: 'menu', location: 'song/context' } },
    { input: ALBUM, context: { source: 'menu', location: 'album/context' } },
  ])

it('runs with what the menu was opened on, and keeps where from', async () => {
  vi.resetModules()
  const [song, album] = await fromMenus()
  expect(song?.outcome).toEqual({ action: { type: 'toast', message: 'From song/context: song Purple Rain' } })
  expect(album?.outcome).toEqual({ action: { type: 'toast', message: 'From album/context: album Lemonade' } })
  expect(album?.kept).toEqual({ places: ['song/context', 'album/context'], last: 'Lemonade' })
})

it('stands in all nine menus of the library and the app, and runs from each', async () => {
  vi.resetModules()
  const runs = await onServer(
    'menus-try',
    'lesson/menus',
    // A search result's menu is told what was found, so its test names it.
    NINE.map(([location, input]) => ({ input, context: { source: 'menu', location, ...(location === 'search/result' ? { kind: 'song' } : {}) } })),
  )
  expect(runs.map((run) => run.outcome)).toEqual(
    ['song Purple Rain', 'album Lemonade', 'artist Prince', 'playlist Late night', 'Funk', 'song Purple Rain', 'song Purple Rain', 'song Purple Rain', 'nothing'].map((what, at) => ({
      action: { type: 'toast', message: `From ${NINE[at]?.[0]}: ${what}` },
    })),
  )
  expect(runs.at(-1)?.kept).toEqual({ places: NINE.map(([location]) => location), last: 'nothing' })
})

it('runs with nothing when its menu was opened on nothing', async () => {
  vi.resetModules()
  const [sidebar] = await onServer('menus-try', 'lesson/menus', [{ context: { source: 'menu', location: 'sidebar' } }])
  expect(sidebar?.outcome).toEqual({ action: { type: 'toast', message: 'From sidebar: nothing' } })
  expect(sidebar?.kept).toEqual({ places: ['sidebar'], last: 'nothing' })
})

it('says so when what its menu was opened on is no longer in the library, and keeps nothing', async () => {
  vi.resetModules()
  const [gone] = await onServer('menus-try', 'lesson/menus', [{ input: null, context: { source: 'menu', location: 'album/context' } }])
  expect(gone?.outcome).toEqual({ action: { type: 'toast', message: 'No longer in the library' } })
  expect(gone?.kept).toBeUndefined()
})

it('is told the id alone where the admin has not allowed library.read', async () => {
  vi.resetModules()
  const [song] = await onServer('menus-try', 'lesson/menus', [{ input: SONG, context: { source: 'menu', location: 'song/context' } }], { granted: allBut('library.read') })
  expect(song?.outcome).toEqual({ action: { type: 'toast', message: 'From song/context: song s1' } })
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
  expect(words.filter((word) => word === 'Playground’s item is here')).toHaveLength(9)
  expect(words.filter((word) => word === 'No item of Playground’s here')).toHaveLength(2)
  await walk(page, [{ expect: 'text', text: 'No practice item has run yet' }])
  await page.unmount()
})
