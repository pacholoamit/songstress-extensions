import { type PlayerState, type Song, SongstressError } from 'songstress/client'
import type { MockHost, MockHostOptions } from 'songstress/testing'
import { afterEach, expect, it, vi } from 'vitest'
import { clientHost, lessonContext, PHONE } from '../../kit/testing'
import { showsDone, wordsOf } from '../../kit/tree'
import { walk } from '../../kit/walk'
import { lesson } from './lesson'

// The lesson walked as a person takes it. The person uses the app's own
// controls, and the app tells the lesson with its hooks: the test plays them.
// The mock player does not tell its own changes as hooks (an SDK testing
// gap), so the test does.

let host: MockHost | undefined

afterEach(() => host?.remove())

const SONG: Song = { id: 's1', title: 'Purple Rain', artist: 'Prince', durationS: 520 }
const NEXT: Song = { id: 's2', title: 'Kiss', artist: 'Prince', durationS: 226 }
const PLAYING: PlayerState = { song: SONG, playing: true, positionS: 83, durationS: 520, volume: 1 }

async function lessonPage(player: MockHostOptions['player'] = { queue: [SONG, NEXT], index: 0, playing: true, positionS: 83 }, client = lessonContext('player-read')) {
  const app = clientHost({ player })
  host = app
  vi.resetModules()
  await import('../../client')
  return { app, page: await app.mount('page', 'lesson', client) }
}

it('is done once a pause was heard, and asks the player nothing', async () => {
  const { app, page } = await lessonPage()
  await walk(page, [{ expect: 'text', text: 'Playing: Purple Rain, 83 s' }])
  await walk(page, lesson.test.slice(0, 3), { app: { pause: () => app.emit('onPause', SONG, { ...PLAYING, playing: false }) } })
  await walk(page, [{ expect: 'text', text: 'Paused: Purple Rain, 83 s' }, ...lesson.test.slice(3)])
  expect(app.calls.filter((call) => /^player\.(?!getState)/.test(call.member))).toEqual([])
  await page.unmount()
})

it('hears a skip, the volume and the progress, on a phone too', async () => {
  const { app, page } = await lessonPage(undefined, lessonContext('player-read', PHONE))
  await walk(page, [{ app: 'skip' }, { expect: 'text', text: 'onTrackChange: Kiss' }], { app: { skip: () => app.emit('onTrackChange', NEXT, { ...PLAYING, song: NEXT, positionS: 0 }) } })
  expect(showsDone(page.tree)).toBe(true)
  await app.emit('onVolumeChange', 0.5)
  await app.emit('onProgress', 12, { ...PLAYING, song: NEXT, positionS: 12 })
  await walk(page, [{ expect: 'text', text: 'onVolumeChange: 50 in 100' }, { expect: 'text', text: 'Playing: Kiss, 12 s' }])
  await walk(page, [{ press: 'Read the state now' }, { expect: 'text', text: 'player.getState: Purple Rain, playing' }])
  await page.unmount()
})

it('says nothing is told while the member listens privately', async () => {
  // The mock player answers getState to a member listening privately (an SDK
  // testing gap): the test answers as the app does.
  const app = clientHost({
    player: { queue: [SONG], index: 0, playing: true },
    answers: {
      'player.getState': () => {
        throw new SongstressError('not-available', 'You listen privately.')
      },
    },
  })
  host = app
  vi.resetModules()
  await import('../../client')
  const page = await app.mount('page', 'lesson', lessonContext('player-read'))
  await walk(page, [{ press: 'Read the state now' }, { expect: 'text', text: 'player.getState: not told, while you listen privately' }])
  expect(wordsOf(page.tree)).not.toContain('This lesson needs your yes')
  await page.unmount()
})
