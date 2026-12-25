import type { QueueState, Song } from 'songstress/client'
import type { MockHost } from 'songstress/testing'
import { afterEach, expect, it, vi } from 'vitest'
import { allBut, clientHost, lessonContext, PHONE } from '../../kit/testing'
import { showsDone, wordsOf } from '../../kit/tree'
import { walk } from '../../kit/walk'
import { lesson } from './lesson'

// The lesson walked as a person takes it, on a mock app whose player plays a
// song of the person's own, with one more of theirs to come. The lesson
// changes only the songs it added. A change made elsewhere in the app the test
// tells with onQueueChange.

let host: MockHost | undefined

afterEach(() => host?.remove())

const THEIRS: Song[] = [
  { id: 's8', title: 'Purple Rain', artist: 'Prince' },
  { id: 's9', title: 'Kiss', artist: 'Prince' },
]
const SONGS: Song[] = [
  { id: 's1', title: 'So What', artist: 'Miles Davis' },
  { id: 's2', title: 'Blue in Green', artist: 'Miles Davis' },
  { id: 's3', title: 'Naima', artist: 'John Coltrane' },
]

async function lessonPage(client = lessonContext('queue')) {
  const app = clientHost({ library: { songs: [...SONGS, ...THEIRS] }, player: { queue: THEIRS, index: 0, playing: true, library: SONGS } })
  host = app
  vi.resetModules()
  await import('../../client')
  return { app, page: await app.mount('page', 'lesson', client) }
}

it('is done once its two songs were added next, swapped and taken out, and the song playing plays on', async () => {
  const { app, page } = await lessonPage()
  await walk(page, lesson.test.slice(0, 3), { host: app })
  // The library's first two by title the queue does not hold: Blue in Green, Naima.
  expect(app.player.queue).toEqual(['s8', 's2', 's3', 's9'])
  expect(wordsOf(page.tree)).toContain('Added by this lesson')
  await walk(page, lesson.test.slice(3, 5), { host: app })
  expect(app.player.queue).toEqual(['s8', 's3', 's2', 's9'])
  expect(showsDone(page.tree)).toBe(false)
  await walk(page, lesson.test.slice(5), { host: app })
  expect(app.player).toMatchObject({ queue: ['s8', 's9'], song: 's8', playing: true })
  expect(app.calls.some((call) => call.member === 'queue.clear')).toBe(false)
  await page.unmount()
})

it('hears a change made elsewhere, and offers the app’s own add, on a phone too', async () => {
  const { app, page } = await lessonPage(lessonContext('queue', PHONE))
  await walk(page, [{ expect: 'text', text: '1 song to come' }, { press: 'Add two practice songs to play next' }, { expect: 'text', text: '3 songs to come' }], { host: app })
  expect(await page.press('Add one more at the end')).toEqual({ type: 'queue', what: { songIds: ['s2'] } })
  const elsewhere: QueueState = { songs: [THEIRS[0] as Song, ...SONGS, THEIRS[1] as Song], index: 0 }
  await app.emit('onQueueChange', elsewhere)
  await walk(page, [{ expect: 'text', text: '4 songs to come' }])
  await page.unmount()
})

it('offers no change before the member said yes to it', async () => {
  const app = clientHost({ library: { songs: [...SONGS, ...THEIRS] }, player: { queue: THEIRS, index: 0, playing: true } })
  host = app
  app.setGranted(allBut('player.control'), { userId: 'member' })
  vi.resetModules()
  await import('../../client')
  const page = await app.mount('page', 'lesson', lessonContext('queue'))
  await walk(page, [{ expect: 'text', text: 'This lesson needs your yes' }, { expect: 'text', text: 'This part runs once the permission above is allowed.' }])
  expect(wordsOf(page.tree)).not.toContain('Add two practice songs to play next')
  await page.unmount()
})
