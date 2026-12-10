import type { Song } from 'songstress/client'
import type { MockHost } from 'songstress/testing'
import { afterEach, expect, it, vi } from 'vitest'
import { clientHost, lessonContext, PHONE } from '../../kit/testing'
import { showsDone, wordsOf } from '../../kit/tree'
import { walk } from '../../kit/walk'
import { lesson } from './lesson'

// The lesson walked as a person takes it: what they do in the app is told to
// the lesson by its hooks, which the test plays as the app would.

let host: MockHost | undefined

afterEach(() => host?.remove())

const SONG: Song = { id: 's1', title: 'Purple Rain', artist: 'Prince' }

async function lessonPage(client = lessonContext('app-events')) {
  const app = clientHost()
  host = app
  vi.resetModules()
  await import('../../client')
  return { app, page: await app.mount('page', 'lesson', client) }
}

it('is done once the full player opened and closed, and the look changed', async () => {
  const { app, page } = await lessonPage()
  const told = {
    'open full player': () => app.emit('onNavigate', { screen: 'nowPlaying' }),
    'close full player': () => app.emit('onNavigate', { page: 'lesson' }),
    'appearance dark': () => app.emit('onAppearanceChange', { scheme: 'dark', theme: 'songstress' }),
  }
  await walk(page, lesson.test.slice(0, 4), { app: told })
  expect(wordsOf(page.tree)).toEqual(expect.arrayContaining(['onNavigate: the nowPlaying screen', 'onNavigate: this extension\'s page lesson']))
  expect(showsDone(page.tree)).toBe(false)
  await walk(page, lesson.test.slice(4), { app: told })
  await page.unmount()
})

it('hears the album opened, the app behind and the server lost, and a heart, on a phone too', async () => {
  const { app, page } = await lessonPage(lessonContext('app-events', PHONE))
  await app.emit('onNavigate', { library: 'album', id: 'al1' })
  await app.emit('onVisibilityChange', false)
  await app.emit('onConnectionChange', false)
  await walk(page, [{ app: 'heart song' }, { expect: 'text', text: 'onFavorite: Purple Rain marked' }], {
    app: { 'heart song': () => app.emit('onFavorite', { type: 'song', song: SONG }, { userId: 'member', favorite: true, at: '2026-12-11T00:00:00Z' }) },
  })
  expect(wordsOf(page.tree)).toEqual(expect.arrayContaining(['onNavigate: the album al1', 'onVisibilityChange: behind', 'onConnectionChange: server lost']))
  // A place other than the full player first meets nothing.
  expect(showsDone(page.tree)).toBe(false)
  await page.unmount()
})
