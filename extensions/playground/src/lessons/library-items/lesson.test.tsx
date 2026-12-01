import type { Song } from 'songstress'
import { createMockHost, type MockHost, type MockHostOptions } from 'songstress/testing'
import { afterEach, expect, it, vi } from 'vitest'
import manifest from '../../../songstress.json'
import { lessonContext, PHONE } from '../../kit/testing'
import { nodesOf, showsDone, wordsOf } from '../../kit/tree'
import { walk } from '../../kit/walk'
import { lesson } from './lesson'

// The lesson walked as a person takes it, on a mock app: its steps are the
// ones the web app's and the phones' tests take too. The app carries out the
// `queue` action itself; the mock app does not, so the test tells the lesson
// of the queue's change as the app would.

const SONGS: Song[] = [
  { id: 's1', title: 'Blue in Green', artist: 'Miles Davis', artistId: 'ar1', album: 'Kind of Blue', albumId: 'al1' },
  { id: 's2', title: 'So What', artist: 'Miles Davis', artistId: 'ar1', album: 'Kind of Blue', albumId: 'al1' },
  { id: 's3', title: 'Naima', artist: 'John Coltrane', artistId: 'ar2', album: 'Giant Steps', albumId: 'al2' },
]
const LIBRARY: MockHostOptions['library'] = {
  songs: SONGS,
  albums: [{ id: 'al1', name: 'Kind of Blue', artist: 'Miles Davis' }, { id: 'al2', name: 'Giant Steps', artist: 'John Coltrane' }],
  artists: [{ id: 'ar1', name: 'Miles Davis' }, { id: 'ar2', name: 'John Coltrane' }],
  playlists: [{ id: 'pl1', name: 'Late night', public: true, songIds: ['s1', 's3'] }],
}

let host: MockHost

async function start(options: Omit<MockHostOptions, 'manifest' | 'side'>) {
  host = createMockHost({ library: LIBRARY, ...options, manifest, side: 'client' })
  vi.resetModules()
  await import('../../client')
}

afterEach(() => host.remove())

const kinds = (tree: unknown) => nodesOf(tree).flatMap((node) => (['song', 'album', 'artist', 'playlist'].includes(node.type) ? [node.type] : []))
const play = (tree: unknown) => nodesOf(tree).filter((node) => node.type === 'play-button' || (node.type === 'button' && JSON.stringify(node.action).includes('"play"')))

it('is done once a song was put next in the queue, and offers Play while nothing plays', async () => {
  await start({ player: { queue: [] } })
  const page = await host.mount('page', 'lesson', lessonContext('library-items'))
  await vi.waitFor(() => expect(kinds(page.tree)).toEqual(['song', 'song', 'song', 'album', 'album', 'artist', 'artist', 'playlist']))
  await vi.waitFor(() => expect(play(page.tree)).toHaveLength(2))
  expect(await page.press('Play it next')).toEqual({ type: 'queue', what: { songIds: ['s1'] }, next: true })
  await host.emit('onQueueChange', { songs: [SONGS[0] as Song], index: -1 })
  await walk(page, lesson.test.slice(1), { host })
  expect(wordsOf(page.tree)).toContain('Your queue changed')
  await page.unmount()
})

it('never offers Play while music plays, on a phone too', async () => {
  await start({ player: { queue: [SONGS[2] as Song], index: 0, playing: true } })
  const page = await host.mount('page', 'lesson', lessonContext('library-items', PHONE))
  await vi.waitFor(() => expect(kinds(page.tree)).toContain('song'))
  expect(play(page.tree)).toEqual([])
  expect(showsDone(page.tree)).toBe(false)
  await page.unmount()
})

it('says when the library is empty, and when it did not answer, with a way to try again', async () => {
  await start({ library: {}, player: { queue: [] } })
  const empty = await host.mount('page', 'lesson', lessonContext('library-items'))
  await vi.waitFor(() => expect(wordsOf(empty.tree)).toContain('No songs yet'))
  await empty.unmount()
  host.remove()
  await start({ answers: { 'library.listSongs': () => Promise.reject(new Error('down')) } })
  const page = await host.mount('page', 'lesson', lessonContext('library-items'))
  await vi.waitFor(() => expect(wordsOf(page.tree)).toContain('The library did not answer'))
  await page.press('Try again')
  await page.unmount()
})
