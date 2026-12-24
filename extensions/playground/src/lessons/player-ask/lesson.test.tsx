import type { PlayerState, Song } from 'songstress/client'
import type { MockHost, MockHostOptions } from 'songstress/testing'
import { afterEach, expect, it, vi } from 'vitest'
import { clientHost, lessonContext, PHONE } from '../../kit/testing'
import { showsDone, wordsOf } from '../../kit/tree'
import { walk } from '../../kit/walk'
import { lesson } from './lesson'

// The lesson walked as a person takes it, on a mock app whose player plays a
// song of the person's own. The mock player changes as it is asked but tells
// no hook of it (an SDK testing gap): the test tells each, as the app does.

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

/** What the app tells once the player changed: the state, as the hooks carry it. */
function told(app: MockHost): PlayerState {
  const { song: id, playing, positionS, volume } = app.player
  const song = [...SONGS, THEIRS].find((one) => one.id === id) ?? null
  return { song, playing, positionS, durationS: song?.durationS ?? 0, volume }
}

it('is done once shuffle was changed and put back, and leaves the person’s song playing', async () => {
  const { app, page } = await lessonPage({ queue: [THEIRS], index: 0, playing: true, shuffle: false, repeat: 'off' })
  await walk(page, [{ expect: 'text', text: 'Something of yours is in the player: Playground leaves it as it is' }])
  expect(wordsOf(page.tree)).not.toContain('Play three practice songs')
  await walk(page, lesson.test.slice(0, 1))
  expect(app.player.shuffle).toBe(true)
  await app.emit('onShuffleChange', true)
  expect(showsDone(page.tree)).toBe(false)
  await walk(page, lesson.test.slice(1, 2))
  expect(app.player).toMatchObject({ shuffle: false, repeat: 'off', playing: true, song: 's9', queue: ['s9'] })
  await app.emit('onShuffleChange', false)
  await walk(page, lesson.test.slice(2))
  await page.unmount()
})

it('puts repeat back as it was, not as off', async () => {
  const { app, page } = await lessonPage({ queue: [THEIRS], index: 0, playing: true, repeat: 'all' })
  await walk(page, [{ expect: 'text', text: 'Something of yours is in the player: Playground leaves it as it is' }, { choose: 'Repeat', option: 'One' }])
  await app.emit('onRepeatChange', 'one')
  await walk(page, [{ press: 'Put shuffle and repeat back' }])
  expect(app.player.repeat).toBe('all')
  await page.unmount()
})

it('plays its songs only into an empty player, and shows their controls only while one plays, on a phone too', async () => {
  const { app, page } = await lessonPage({ queue: [], playing: false }, lessonContext('player-ask', PHONE))
  await walk(page, [{ expect: 'text', text: 'Play three practice songs' }, { press: 'Play three practice songs' }, { expect: 'text', text: 'Playing 3 practice songs' }])
  // The library's first three, by title.
  expect(app.player.queue).toEqual(['s2', 's3', 's1'])
  await app.emit('onTrackChange', SONGS[1], told(app))
  await walk(page, [{ expect: 'text', text: 'A practice song plays: Blue in Green' }, { press: 'Next song' }])
  expect(app.player.song).toBe('s3')
  await app.emit('onTrackChange', SONGS[2], told(app))
  await walk(page, [{ press: 'Pause it' }])
  expect(app.player.playing).toBe(false)
  await app.emit('onPause', SONGS[2], told(app))
  await walk(page, [{ expect: 'text', text: 'Play it' }])
  expect(wordsOf(page.tree)).not.toContain('Pause it')
  expect(showsDone(page.tree)).toBe(false)
  // The person plays a song of their own: the controls go.
  await app.emit('onTrackChange', THEIRS, { ...told(app), song: THEIRS })
  await walk(page, [{ expect: 'text', text: 'Something of yours is in the player: Playground leaves it as it is' }])
  expect(wordsOf(page.tree)).not.toContain('Next song')
  expect(app.calls.some((call) => call.member === 'player.setVolume')).toBe(false)
  await page.unmount()
})
