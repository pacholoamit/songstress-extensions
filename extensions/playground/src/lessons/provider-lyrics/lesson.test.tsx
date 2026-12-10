import type { TrackQuery } from 'songstress/client'
import { songstress } from 'songstress/server'
import type { MockHost } from 'songstress/testing'
import { afterEach, expect, it, vi } from 'vitest'
import { clientHost, lessonContext, onServer, PHONE, serverHost, standIn } from '../../kit/testing'
import { showsDone } from '../../kit/tree'
import { walk } from '../../kit/walk'
import { lesson } from './lesson'

// The lesson walked as a person takes it: the practice lyrics source runs in
// place on a mock server, and in the app a stand-in answers what it answered.
// Registered for real, it answers the server's own asks with "none".

let host: MockHost | undefined

afterEach(() => host?.remove())

const SCALE: TrackQuery = { title: 'C Major Scale', artist: 'The Practice Rooms', album: 'Scales and Arpeggios', durationS: 16 }
const NONE = 'lesson/provider-run'
const find = (song: TrackQuery) => ({ input: { part: 'lyrics', method: 'find', args: [song] } })

it('finds synced, plain, instrumental and none in place', async () => {
  vi.resetModules()
  const runs = await onServer('provider-run', NONE, [
    find(SCALE),
    find({ title: 'a minor arpeggio', artist: 'the practice rooms' }),
    find({ title: 'Tuning Note A440', artist: 'The Practice Rooms' }),
    find({ title: 'Unwritten Song', artist: 'Nobody Yet' }),
  ])
  expect(runs.map((run) => run.outcome?.value)).toEqual([
    { answer: { status: 'found', synced: true, lines: ['Do', 'Re', 'Mi', 'Fa', 'Sol', 'La', 'Ti', 'Do'].map((text, at) => ({ text, startS: at * 2 })) } },
    { answer: { status: 'found', synced: false, lines: [{ text: 'A, then C,' }, { text: 'then E,' }, { text: 'and A again.' }] } },
    { answer: { status: 'instrumental' } },
    { answer: { status: 'none' } },
  ])
})

it('answers the server’s own asks with none, whoever asks', async () => {
  vi.resetModules()
  host = await serverHost()
  const source = host.provider('lyrics', 'playground')
  await songstress.storage.set('lesson/provider-lyrics', { on: true }, { userId: 'member' })
  expect(await source.find(SCALE, {})).toEqual({ status: 'none' })
  expect(await source.find(SCALE, { userId: 'member' })).toEqual({ status: 'none' })
})

async function lessonPage(runs: Parameters<typeof onServer>[2], client = lessonContext('provider-lyrics')) {
  vi.resetModules()
  const recorded = await onServer('provider-run', NONE, runs)
  const app = clientHost()
  host = app
  vi.resetModules()
  await import('../../client')
  standIn(app, 'provider-run', NONE, recorded)
  return app.mount('page', 'lesson', client)
}

it('is done once a practice song’s lyrics were found in place', async () => {
  const page = await lessonPage([find(SCALE)])
  await walk(page, lesson.test)
  await page.unmount()
})

it('says what a song without words answers, and is not done by it, on a phone too', async () => {
  const page = await lessonPage([find({ title: 'Unwritten Song', artist: 'Nobody Yet' })], lessonContext('provider-lyrics', PHONE))
  await walk(page, [{ choose: 'Song', option: 'A song it does not know' }, { press: 'Find in place' }, { expect: 'text', text: 'None: the source does not have them' }])
  expect(showsDone(page.tree)).toBe(false)
  await page.unmount()
})
