import type { JsonValue } from 'songstress/client'
import { songstress } from 'songstress/server'
import type { MockHost } from 'songstress/testing'
import { afterEach, expect, it, vi } from 'vitest'
import { clientHost, lessonContext, PHONE, serverHost } from '../../kit/testing'
import { showsDone, wordsOf } from '../../kit/tree'
import { walk } from '../../kit/walk'
import { lesson } from './lesson'

// The lesson walked as a person takes it. The panels are the server's: each
// is mounted on a mock server with what its screen tells it, and what its
// renderer kept reaches the lesson page as a write of server code's does.

let host: MockHost | undefined

afterEach(() => host?.remove())

const SONG = { id: 's1', title: 'Purple Rain', artist: 'Prince' }
const ALBUM = { id: 'a1', name: 'Lemonade', artist: 'Beyoncé' }
const kept = () => songstress.storage.get<JsonValue>('lesson/panels', { userId: 'member' })

/** The server's side: the album's panel, then the player's, then the album's again. */
async function onTheServer() {
  vi.resetModules()
  host = await serverHost()
  const album = await host.mount('panel', 'practice-album', { album: ALBUM, client: PHONE })
  const first = await kept()
  const playing = await host.mount('panel', 'practice-now-playing', { song: SONG })
  const second = await kept()
  const back = await album.press('Back to the lesson')
  const words = [...wordsOf(album.tree), ...wordsOf(playing.tree)]
  const writes = host.calls.filter((call) => call.member === 'storage.set').length
  await host.mount('panel', 'practice-album', { album: ALBUM })
  const again = host.calls.filter((call) => call.member === 'storage.set').length
  host.remove()
  return { first, second, back, words, writes, again }
}

it('tells each panel its page, and keeps where it was drawn once', async () => {
  const server = await onTheServer()
  expect(server.words).toEqual(['A panel on album, told Lemonade', 'Back to the lesson', 'A panel on now-playing, told Purple Rain', 'Back to the lesson'])
  expect(server.back).toEqual({ type: 'navigate', to: { page: 'lesson', params: { lesson: 'panels' } } })
  expect(server.first).toEqual({ album: 'Lemonade' })
  expect(server.second).toEqual({ album: 'Lemonade', 'now-playing': 'Purple Rain' })
  expect(server.again).toBe(server.writes)
})

it('is told a playlist by its id alone where it may not read it, and says so', async () => {
  vi.resetModules()
  host = await serverHost()
  const [whole, byId] = [await host.mount('panel', 'practice-playlist', { playlist: { id: 'p1', name: 'Late night' } }), await host.mount('panel', 'practice-playlist', { playlist: { id: 'p1' } })]
  expect([wordsOf(whole.tree)[0], wordsOf(byId.tree)[0]]).toEqual(['A panel on playlist, told Late night', 'A panel on playlist, told p1'])
})

it('tells a panel nothing on Home', async () => {
  vi.resetModules()
  host = await serverHost()
  const home = await host.mount('panel', 'practice-home')
  expect(wordsOf(home.tree)[0]).toBe('A panel on home, told nothing')
})

it('is done once panels were drawn in two places, the player among them', async () => {
  const server = await onTheServer()
  const app = clientHost()
  host = app
  vi.resetModules()
  await import('../../client')
  const page = await app.mount('page', 'lesson', lessonContext('panels'))
  await walk(page, lesson.test.slice(0, 2), { host: app })
  expect(app.surface().context).toEqual({ panels: true })
  await app.setStored('lesson/panels', server.first)
  await walk(page, lesson.test.slice(2, 3), { host: app })
  expect(showsDone(page.tree)).toBe(false)
  await app.setStored('lesson/panels', server.second)
  await walk(page, lesson.test.slice(3), { host: app })
  await page.unmount()
})

it('lists the five places, on a phone too', async () => {
  host = clientHost()
  vi.resetModules()
  await import('../../client')
  const page = await host.mount('page', 'lesson', lessonContext('panels', PHONE))
  const words = wordsOf(page.tree)
  for (const place of ['home', 'now-playing', 'album', 'artist', 'playlist']) expect(words).toContain(place)
  await page.unmount()
})
