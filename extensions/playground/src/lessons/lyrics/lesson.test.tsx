import type { Lyrics, PlayerState, Song } from 'songstress/client'
import type { MockHost } from 'songstress/testing'
import { afterEach, expect, it, vi } from 'vitest'
import { clientHost, lessonContext, PHONE } from '../../kit/testing'
import { named, showsDone, wordsOf } from '../../kit/tree'
import { walk } from '../../kit/walk'
import { lesson } from './lesson'

// The lesson walked as a person takes it. The person plays a song with the
// app's own controls, and the app tells the lesson of it and of each line
// sung: the test plays those as the app's hooks.

let host: MockHost | undefined

afterEach(() => host?.remove())

const SONG: Song = { id: 's1', title: 'Purple Rain', artist: 'Prince', durationS: 520 }
const OTHER: Song = { id: 's2', title: 'Kiss', artist: 'Prince' }
const SYNCED: Lyrics = {
  synced: true,
  lines: [
    { text: 'I never meant to cause you any sorrow', startS: 50 },
    { text: 'I never meant to cause you any pain', startS: 56 },
    { text: '', startS: 62 },
  ],
}
const PLAYING: PlayerState = { song: SONG, playing: true, positionS: 0, durationS: 520, volume: 1 }

async function lessonPage(client = lessonContext('lyrics')) {
  const app = clientHost({ library: { lyrics: { s1: SYNCED, s2: { synced: false, lines: [{ text: 'You don’t have to be beautiful' }] } } }, player: { queue: [] } })
  host = app
  vi.resetModules()
  await import('../../client')
  const page = await app.mount('page', 'lesson', client)
  const plays = (song: Song) => () => app.emit('onTrackChange', song, { ...PLAYING, song })
  return { app, page, plays }
}

it('is done once a song with synced lyrics played on until a line was sung', async () => {
  const { app, page, plays } = await lessonPage()
  const sings = () => app.emit('onLyricsLine', { index: 1, text: 'I never meant to cause you any pain', startS: 56 }, SONG)
  await walk(page, lesson.test.slice(0, 3), { app: { play: plays(SONG) } })
  expect(showsDone(page.tree)).toBe(false)
  await walk(page, lesson.test.slice(3), { app: { 'sing line': sings } })
  expect(app.player.playing).toBe(false)
  await page.unmount()
})

it('says when a song’s lyrics are plain, on a phone too', async () => {
  const { page, plays } = await lessonPage(lessonContext('lyrics', PHONE))
  await walk(page, [{ app: 'play' }, { expect: 'text', text: 'Kiss, plain' }, { expect: 'text', text: 'These lyrics are plain: try another song' }], { app: { play: plays(OTHER) } })
  expect(wordsOf(page.tree)).not.toContain('Sung now')
  // Another song has synced ones: the hint goes with the step it was for.
  await walk(page, [{ app: 'play' }], { app: { play: plays(SONG) } })
  await page.until(({ tree }) => (named(tree, 'do-1')?.leading as { tone?: string } | undefined)?.tone === 'success')
  expect(named(page.tree, 'do-1')?.subtitle).toBeUndefined()
  await page.unmount()
})
