import type { Song } from 'songstress/client'
import type { MockHost, MockHostOptions } from 'songstress/testing'
import { afterEach, expect, it, vi } from 'vitest'
import { allBut, ASKED, clientHost, lessonContext, PHONE } from '../../kit/testing'
import { showsDone, wordsOf } from '../../kit/tree'
import { walk } from '../../kit/walk'
import { lesson } from './lesson'

// The lesson walked as a person takes it, on a mock app whose player plays a
// song of the person's own and tells its hooks of what it is asked, as an
// app's does.

let host: MockHost | undefined

afterEach(() => host?.remove())

const THEIRS: Song = { id: 's9', title: 'Purple Rain', artist: 'Prince', durationS: 520 }
const SONGS: Song[] = [
  { id: 's1', title: 'So What', artist: 'Miles Davis', durationS: 562 },
  { id: 's2', title: 'Blue in Green', artist: 'Miles Davis', durationS: 337 },
  { id: 's3', title: 'Naima', artist: 'John Coltrane', durationS: 261 },
]

async function lessonPage(player: MockHostOptions['player'], client = lessonContext('player-ask')) {
  // The songs the player may name: the library's.
  const app = clientHost({ library: { songs: SONGS }, player: { library: [...SONGS, THEIRS], ...player } })
  host = app
  vi.resetModules()
  await import('../../client')
  return { app, page: await app.mount('page', 'lesson', client) }
}

it('is done once shuffle was changed and put back, and leaves the person’s song playing', async () => {
  const { app, page } = await lessonPage({ queue: [THEIRS], index: 0, playing: true, shuffle: false, repeat: 'off' })
  await walk(page, [{ expect: 'text', text: 'Something of yours is in the player: Playground leaves it as it is' }])
  expect(wordsOf(page.tree)).not.toContain('Play three practice songs')
  await walk(page, lesson.test.slice(0, 1))
  expect(app.player.shuffle).toBe(true)
  expect(showsDone(page.tree)).toBe(false)
  await walk(page, lesson.test.slice(1, 2))
  expect(app.player).toMatchObject({ shuffle: false, repeat: 'off', playing: true, song: 's9', queue: ['s9'] })
  await walk(page, lesson.test.slice(2))
  await page.unmount()
})

it('puts repeat back as it was, not as off', async () => {
  const { app, page } = await lessonPage({ queue: [THEIRS], index: 0, playing: true, repeat: 'all' })
  await walk(page, [{ expect: 'text', text: 'Something of yours is in the player: Playground leaves it as it is' }, { choose: 'Repeat', option: 'One' }])
  await walk(page, [{ press: 'Put shuffle and repeat back' }])
  expect(app.player.repeat).toBe('all')
  await page.unmount()
})

it('plays its songs only into an empty player, and shows their controls only while one plays, on a phone too', async () => {
  const { app, page } = await lessonPage({ queue: [], playing: false }, lessonContext('player-ask', PHONE))
  await walk(page, [{ expect: 'text', text: 'Play three practice songs' }, { press: 'Play three practice songs' }, { expect: 'text', text: 'Playing 3 practice songs' }])
  // The library's first three, by title.
  expect(app.player.queue).toEqual(['s2', 's3', 's1'])
  await walk(page, [{ expect: 'text', text: 'A practice song plays: Blue in Green' }, { press: 'Next song' }])
  expect(app.player.song).toBe('s3')
  await walk(page, [{ press: 'Pause it' }])
  expect(app.player.playing).toBe(false)
  await walk(page, [{ expect: 'text', text: 'Play it' }])
  expect(wordsOf(page.tree)).not.toContain('Pause it')
  expect(showsDone(page.tree)).toBe(false)
  // The person plays a song of their own: the controls go.
  await app.emit('onTrackChange', THEIRS, { song: THEIRS, playing: true, positionS: 0, durationS: 520, volume: 1 })
  await walk(page, [{ expect: 'text', text: 'Something of yours is in the player: Playground leaves it as it is' }])
  expect(wordsOf(page.tree)).not.toContain('Next song')
  expect(app.calls.some((call) => call.member === 'player.setVolume')).toBe(false)
  await page.unmount()
})

it('offers no control before the member said yes to it, and leads to where they do', async () => {
  const app = clientHost({ library: { songs: SONGS }, player: { queue: [THEIRS], index: 0, playing: true } })
  host = app
  app.setGranted(allBut('player.control'), { userId: 'member' })
  vi.resetModules()
  await import('../../client')
  const page = await app.mount('page', 'lesson', lessonContext('player-ask'))
  await walk(page, [{ expect: 'text', text: 'This part runs once the permission above is allowed.' }, { expect: 'text', text: 'This lesson needs your yes' }])
  expect(wordsOf(page.tree)).not.toContain('Shuffle')
  expect(await page.press('Open Privacy')).toEqual({ type: 'navigate', to: { extension: 'privacy' } })
  await page.unmount()
  // They said yes there: the app starts the entry again, and the page offers the controls.
  app.setGranted(ASKED, { userId: 'member' })
  vi.resetModules()
  await import('../../client')
  const again = await app.mount('page', 'lesson', lessonContext('player-ask'))
  await walk(again, [{ expect: 'text', text: 'Something of yours is in the player: Playground leaves it as it is' }, ...lesson.test])
  await again.unmount()
})

it('takes a refusal as an answer: a yes taken back while the page shows', async () => {
  const { app, page } = await lessonPage({ queue: [THEIRS], index: 0, playing: true })
  await walk(page, [{ expect: 'text', text: 'Something of yours is in the player: Playground leaves it as it is' }])
  app.setGranted(allBut('player.control'), { userId: 'member' })
  await walk(page, [{ change: 'Shuffle', to: true }, { expect: 'text', text: 'This part runs once the permission above is allowed.' }])
  expect(app.player).toMatchObject({ shuffle: false, playing: true, song: 's9' })
  await page.unmount()
})
