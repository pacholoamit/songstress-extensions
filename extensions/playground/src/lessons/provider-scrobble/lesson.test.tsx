import { songstress } from 'songstress/server'
import type { MockHost } from 'songstress/testing'
import { afterEach, expect, it, vi } from 'vitest'
import { clientHost, lessonContext, onServer, PHONE, serverHost, standIn } from '../../kit/testing'
import { liveWordsOf, showsDone } from '../../kit/tree'
import { walk } from '../../kit/walk'
import { lesson } from './lesson'
import { HEARD } from './heard'

// The lesson walked as a person takes it: the practice scrobble and radio
// sources run in place on a mock server, and in the app a stand-in answers
// what they answered and hands the page the plays the source kept. Registered
// for real, the scrobble source is told of a member's plays only while that
// member has the lesson on; the radio never answers for real.

let host: MockHost | undefined

afterEach(() => host?.remove())

const SCALE = { id: 'c-major', title: 'C Major Scale', artist: 'The Practice Rooms', album: 'Scales and Arpeggios', durationS: 16 }
const PLAY = { song: SCALE, playedAt: '2026-12-11T09:00:00.000Z' }
const RUNS = [
  { input: { part: 'scrobble', method: 'scrobble', args: [PLAY] } },
  { input: { part: 'recommend', method: 'similarTracks', args: [{ title: SCALE.title, artist: SCALE.artist }, 3] } },
]

it('keeps a play for the member who played it, and answers songs like it by name', async () => {
  vi.resetModules()
  const [told, like] = await onServer('provider-run', HEARD, [...RUNS, ...RUNS.slice(0, 1)])
  expect(told?.outcome?.value).toEqual({ answer: null })
  expect(told?.kept).toEqual([{ title: 'C Major Scale', artist: 'The Practice Rooms' }])
  expect(like?.outcome?.value).toEqual({
    answer: [
      { title: 'A Minor Arpeggio', artist: 'The Practice Rooms', album: 'Scales and Arpeggios', durationS: 12, score: 1 },
      { title: 'Tuning Note A440', artist: 'The Practice Rooms', album: 'Scales and Arpeggios', durationS: 10, score: 0.9 },
      { title: 'Sixty Beats a Minute', artist: 'Metronome Club', album: 'Tempo Studies', durationS: 60, score: 0.8 },
    ],
  })
})

it('is told of a member’s real plays only while they have the lesson on', async () => {
  vi.resetModules()
  host = await serverHost()
  const source = host.provider('scrobble', 'playground')
  await source.scrobble({ ...PLAY, userId: 'member' }, { userId: 'member' })
  expect(await songstress.storage.get(HEARD, { userId: 'member' })).toBeUndefined()
  await songstress.storage.set('lesson/provider-scrobble', { on: true }, { userId: 'member' })
  await source.scrobble({ ...PLAY, userId: 'member' }, { userId: 'member' })
  await source.scrobble({ ...PLAY, userId: 'other' }, { userId: 'other' })
  expect(await songstress.storage.get(HEARD, { userId: 'member' })).toEqual([{ title: 'C Major Scale', artist: 'The Practice Rooms' }])
  expect(await songstress.storage.get(HEARD, { userId: 'other' })).toBeUndefined()
  const radio = host.provider('recommend', 'playground')
  expect(await radio.similarTracks?.({ title: SCALE.title, artist: SCALE.artist }, 3, { userId: 'member' })).toEqual([])
  expect(await radio.artistRadio?.({ artist: SCALE.artist }, 3, {})).toEqual([])
})

it('keeps a play only for the member who ran it, whatever member the call names', async () => {
  vi.resetModules()
  host = await serverHost()
  // The mock runs a command as "member". A play with no playedAt, one with it, and one that names another member deeper.
  await host.run('provider-run', { part: 'scrobble', method: 'scrobble', args: [{ song: SCALE, userId: 'other' }] })
  await host.run('provider-run', { part: 'scrobble', method: 'scrobble', args: [{ ...PLAY, userId: 'other' }] })
  await host.run('provider-run', { part: 'scrobble', method: 'scrobble', args: [{ ...PLAY, song: { ...SCALE, userId: 'other' } }] })
  expect(await songstress.storage.get(HEARD, { userId: 'other' })).toBeUndefined()
  expect(await songstress.storage.get(HEARD, { userId: 'member' })).toHaveLength(3)
})

async function lessonPage(client = lessonContext('provider-scrobble')) {
  vi.resetModules()
  const recorded = await onServer('provider-run', HEARD, RUNS)
  const app = clientHost()
  host = app
  vi.resetModules()
  await import('../../client')
  standIn(app, 'provider-run', HEARD, recorded)
  return app.mount('page', 'lesson', client)
}

it('is done once a play was kept and songs like it were asked, in place', async () => {
  const page = await lessonPage()
  await walk(page, lesson.test.slice(0, 3))
  expect(showsDone(page.tree)).toBe(false)
  await walk(page, lesson.test.slice(3))
  await page.unmount()
})

it('says so while it is told of real plays, and Do it again forgets them, on a phone too', async () => {
  const page = await lessonPage(lessonContext('provider-scrobble', PHONE))
  await walk(page, [{ change: 'Tell it of my real plays', to: true }, { expect: 'text', text: 'On for you' }, ...lesson.test.slice(1)])
  await page.press('Do it again')
  await walk(page, [{ expect: 'text', text: 'Plays the source keeps for you: 0' }])
  expect(await songstress.storage.get('lesson/provider-scrobble')).toBeUndefined()
  expect(await songstress.storage.get(HEARD)).toBeUndefined()
  expect(liveWordsOf(page.tree)).not.toContain('On for you')
  await page.unmount()
})
