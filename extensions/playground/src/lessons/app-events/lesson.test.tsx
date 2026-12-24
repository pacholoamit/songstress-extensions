import type { Song } from 'songstress/client'
import type { MockHost } from 'songstress/testing'
import { afterEach, expect, it, vi } from 'vitest'
import { clientHost, lessonContext, PHONE } from '../../kit/testing'
import { liveWordsOf, showsDone, wordsOf } from '../../kit/tree'
import { walk } from '../../kit/walk'
import { lesson } from './lesson'

// The lesson walked as a person takes it: what they do in the app is told to
// the lesson's listeners, set at the top level of the client entry (its
// client.ts), which the test plays as the app would.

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

const told = (app: MockHost) => ({
  'open album': () => app.emit('onNavigate', { library: 'album', id: 'al1' }),
  'appearance dark': () => app.emit('onAppearanceChange', { scheme: 'dark', theme: 'songstress' }),
  'heart song': () => app.emit('onFavorite', { type: 'song', song: SONG }, { userId: 'member', favorite: true, at: '2026-12-11T00:00:00Z' }),
})

it('is done once an album was opened while it listened, and the look changed', async () => {
  const { app, page } = await lessonPage()
  await walk(page, lesson.test.slice(0, 4), { app: told(app) })
  expect(showsDone(page.tree)).toBe(false)
  await walk(page, lesson.test.slice(4), { app: told(app) })
  await page.unmount()
})

it('hears an album opened on another page, its own page shown again later', async () => {
  const { app, page } = await lessonPage()
  await page.change('Hear every page', true)
  // The person leaves the lesson for the album: its page is no longer shown.
  await page.unmount()
  await app.emit('onNavigate', { library: 'album', id: 'al1' })
  const back = await app.mount('page', 'lesson', lessonContext('app-events'))
  await walk(back, [{ expect: 'text', text: 'onNavigate: the album al1' }])
  await back.unmount()
})

it('keeps nothing until it is turned on, and forgets what it heard on Do it again', async () => {
  const { app, page } = await lessonPage()
  await app.emit('onNavigate', { library: 'album', id: 'al1' })
  await walk(page, [{ expect: 'text', text: 'Off: nothing is kept' }])
  expect(liveWordsOf(page.tree)).toContain('Nothing heard yet')
  await walk(page, [{ change: 'Hear every page', to: true }, { app: 'open album' }, { app: 'appearance dark' }, { expect: 'done' }], { app: told(app) })
  await page.press('Do it again')
  await walk(page, [{ expect: 'text', text: 'Nothing heard yet' }])
  expect(showsDone(page.tree)).toBe(false)
  await page.unmount()
})

it('hears the app behind, the server lost and a heart, on a phone too', async () => {
  const { app, page } = await lessonPage(lessonContext('app-events', PHONE))
  await page.change('Hear every page', true)
  await app.emit('onVisibilityChange', false)
  await app.emit('onConnectionChange', false)
  await walk(page, [{ app: 'heart song' }, { expect: 'text', text: 'onFavorite: Purple Rain marked' }], { app: told(app) })
  expect(wordsOf(page.tree)).toEqual(expect.arrayContaining(['onVisibilityChange: behind', 'onConnectionChange: server lost']))
  // A heart is optional: the album and the look are still to come.
  expect(showsDone(page.tree)).toBe(false)
  await page.unmount()
})
