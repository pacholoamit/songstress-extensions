import type { Album, Song } from 'songstress/client'
import type { MockHost, MockHostOptions } from 'songstress/testing'
import { afterEach, expect, it, vi } from 'vitest'
import { allBut, clientHost, lessonContext, onServer, PHONE, serverHost, standIn } from '../../kit/testing'
import { showsDone, wordsOf } from '../../kit/tree'
import { WORDS } from '../../kit/words'
import { walk } from '../../kit/walk'
import { lesson } from './lesson'

// The lesson walked as a person takes it. Pages are read in the app; an item
// is opened on a mock server, and in the app a stand-in answers as the
// server's command did. The mock host answers every read from the library it
// is given.

let host: MockHost | undefined

afterEach(() => host?.remove())

const SONGS: Song[] = [
  { id: 's1', title: 'So What', artist: 'Miles Davis', albumId: 'al1', track: 1, genre: 'Jazz' },
  { id: 's2', title: 'Blue in Green', artist: 'Miles Davis', albumId: 'al1', track: 3, genre: 'Jazz' },
  { id: 's3', title: 'Naima', artist: 'John Coltrane', albumId: 'al2', genre: 'Jazz' },
]
const ALBUMS: Album[] = ['Kind of Blue', 'Giant Steps', 'Lemonade', 'Purple Rain', 'Blue', 'Kid A', 'Ok Computer'].map((name, at) => ({
  id: `al${at + 1}`,
  name,
  artist: 'Someone',
}))
const LIBRARY: MockHostOptions['library'] = {
  songs: SONGS,
  albums: ALBUMS,
  artists: [{ id: 'ar1', name: 'Miles Davis', albumCount: 1 }],
  genres: [{ name: 'Jazz', songCount: 3 }],
  playlists: [
    { id: 'p1', name: 'Late night', public: true, songIds: ['s3'] },
    { id: 'p2', name: 'Mine alone', ownerId: 'member', public: false, songIds: ['s1', 's2'] },
  ],
}

async function lessonPage(options: Omit<MockHostOptions, 'manifest' | 'side'> = { library: LIBRARY }, client = lessonContext('library')) {
  const app = clientHost(options)
  host = app
  vi.resetModules()
  await import('../../client')
  return { app, page: await app.mount('page', 'lesson', client) }
}

it('opens an album, a song and a genre on the server, and searches there', async () => {
  vi.resetModules()
  const runs = await onServer(
    'library-open',
    'lesson/library',
    [{ input: { kind: 'albums', id: 'al1' } }, { input: { kind: 'songs', id: 's3' } }, { input: { kind: 'genres', id: 'Jazz' } }, { input: { kind: 'songs', id: 'gone' } }],
    { library: LIBRARY },
  )
  expect(runs.map((run) => run.outcome?.value)).toEqual([
    { title: 'Kind of Blue', lines: ['So What', 'Blue in Green'] },
    { title: 'Naima', lines: ['John Coltrane'] },
    { title: 'Jazz', lines: ['Blue in Green', 'Naima', 'So What'] },
    null,
  ])
  vi.resetModules()
  const [found] = await onServer('library-search', 'lesson/library', [{ input: { text: 'Blue' } }], { library: LIBRARY })
  expect(found?.outcome).toEqual({ value: ['Blue in Green', 'Blue', 'Kind of Blue'] })
})

it('opens only a kind it has, never a name every object inherits', async () => {
  vi.resetModules()
  host = await serverHost({ library: LIBRARY })
  for (const kind of ['constructor', '__proto__', 'toString']) {
    await expect(host.run('library-open', { kind, id: 'al1' })).rejects.toThrow(`library-open has no kind ${kind}`)
  }
})

it('is done once a second page loaded and an item opened on the server', async () => {
  vi.resetModules()
  const opened = await onServer('library-open', 'lesson/library', [{ input: { kind: 'albums', id: 'al1' } }], { library: LIBRARY })
  const { app, page } = await lessonPage()
  standIn(app, 'library-open', 'lesson/library', opened)
  await walk(page, lesson.test.slice(0, 4), { host: app })
  expect(showsDone(page.tree)).toBe(false)
  await walk(page, lesson.test.slice(4), { host: app })
  await page.unmount()
})

it('lists your own private playlist only with your yes, and reads the same on a phone', async () => {
  const { page } = await lessonPage({ library: { ...LIBRARY, yes: { member: ['listening.read'] } } }, lessonContext('library', PHONE))
  await walk(page, [{ choose: 'What', option: 'Playlists' }, { expect: 'text', text: 'Showing 1 of 1' }])
  expect(wordsOf(page.tree)).not.toContain('Mine alone')
  await page.unmount()
})

it('says what it needs when the library may not be read, never an error', async () => {
  const { page } = await lessonPage({ library: LIBRARY, granted: allBut('library.read') })
  await walk(page, [{ expect: 'text', text: "Your server's admin hasn't allowed this" }, { expect: 'text', text: WORDS.notYet }])
  await page.unmount()
})
