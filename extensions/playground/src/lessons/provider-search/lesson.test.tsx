import type { SearchQuery } from 'songstress/client'
import { songstress } from 'songstress/server'
import type { MockHost } from 'songstress/testing'
import { afterEach, expect, it, vi } from 'vitest'
import { clientHost, lessonContext, onServer, PHONE, serverHost, standIn } from '../../kit/testing'
import { liveWordsOf, showsDone } from '../../kit/tree'
import { walk } from '../../kit/walk'
import { lesson } from './lesson'

// The lesson walked as a person takes it. The practice catalogue runs in
// place on a mock server (the command provider-run), and in the app a
// stand-in answers what it answered. The catalogue is also a real source,
// registered under the manifest's id: it answers a member only while that
// member has the lesson turned on.

let host: MockHost | undefined

afterEach(() => host?.remove())

const QUERY: SearchQuery = { text: 'scale', types: ['track', 'album', 'artist'], limit: 5, offset: 0 }
const KEY = 'lesson/provider-search'
/** A run in place keeps nothing: the stand-in is given a key no lesson uses. */
const NONE = 'lesson/provider-run'

const RUNS = [
  { input: { part: 'catalogue', method: 'search', args: [QUERY] } },
  { input: { part: 'catalogue', method: 'track', args: ['c-major'] } },
  { input: { part: 'catalogue', method: 'resolve', args: ['https://playground.example/album/scales'] } },
  { input: { part: 'catalogue', method: 'search', args: [{ ...QUERY, text: 'slow down' }] } },
]

it('answers in place: a search, a track by its id, a link, and a failure', async () => {
  vi.resetModules()
  const [found, track, link, slow] = await onServer('provider-run', NONE, RUNS)
  expect(found?.outcome?.value).toMatchObject({
    answer: { tracks: [{ id: 'c-major', title: 'C Major Scale' }], albums: [{ id: 'scales', title: 'Scales and Arpeggios' }], artists: [] },
  })
  expect(track?.outcome?.value).toMatchObject({ answer: { id: 'c-major', artists: ['The Practice Rooms'] } })
  expect(link?.outcome?.value).toMatchObject({ answer: { type: 'album', album: { id: 'scales', tracks: [{ id: 'c-major' }, { id: 'a-minor' }, { id: 'a440' }] } } })
  expect(slow?.outcome?.value).toEqual({ failure: { code: 'rate-limited', message: 'rate-limited', retryAfterS: 30 } })
})

it('answers Songstress for real only a member who turned the lesson on', async () => {
  vi.resetModules()
  host = await serverHost()
  const search = host.provider('search', 'playground')
  const lookup = host.provider('lookup', 'playground')
  const links = host.provider('links', 'playground')
  // Off: nothing, for the member, for another, and for the server itself.
  expect(await search.search(QUERY, { userId: 'member' })).toEqual({})
  expect(await lookup.track?.('c-major', { userId: 'member' })).toBeNull()
  expect(await links.resolve('https://playground.example/track/a440', { userId: 'member' })).toBeNull()
  await songstress.storage.set(KEY, { on: true }, { userId: 'member' })
  expect((await search.search(QUERY, { userId: 'member' })).tracks?.map((one) => one.title)).toEqual(['C Major Scale'])
  expect(await lookup.track?.('c-major', { userId: 'member' })).toMatchObject({ title: 'C Major Scale' })
  expect(await links.resolve('https://playground.example/track/a440', { userId: 'member' })).toMatchObject({ type: 'track', track: { title: 'Tuning Note A440' } })
  expect(await search.search(QUERY, { userId: 'other' })).toEqual({})
  expect(await search.search(QUERY, {})).toEqual({})
})

async function lessonPage(client = lessonContext('provider-search')) {
  vi.resetModules()
  const recorded = await onServer('provider-run', NONE, RUNS)
  const app = clientHost()
  host = app
  vi.resetModules()
  await import('../../client')
  standIn(app, 'provider-run', NONE, recorded)
  return { app, page: await app.mount('page', 'lesson', client) }
}

it('is done once a search answered in place and a result opened by its id', async () => {
  const { app, page } = await lessonPage()
  await walk(page, lesson.test.slice(0, 3), { host: app })
  expect(showsDone(page.tree)).toBe(false)
  await walk(page, lesson.test.slice(3), { host: app })
  await walk(page, [{ press: 'Read the link' }, { expect: 'text', text: 'The link is Scales and Arpeggios' }])
  await page.unmount()
})

it('says so while the source answers the member for real, on a phone too', async () => {
  const { app, page } = await lessonPage(lessonContext('provider-search', PHONE))
  expect(liveWordsOf(page.tree)).not.toContain('On for you')
  await walk(page, [{ change: 'Answer my searches in Songstress', to: true }, { expect: 'text', text: 'On for you' }])
  expect(await songstress.storage.get(KEY)).toEqual({ on: true })
  // Do it again forgets the lesson's key: the source is off again.
  await walk(page, lesson.test.slice(0, 2), { host: app })
  await page.press('Do it again')
  await walk(page, [{ expect: 'text', text: 'Search the practice catalogue' }])
  expect(await songstress.storage.get(KEY)).toBeUndefined()
  expect(liveWordsOf(page.tree)).not.toContain('On for you')
  await page.unmount()
})
