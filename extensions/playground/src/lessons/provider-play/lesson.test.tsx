import { songstress } from 'songstress/server'
import type { MockHost } from 'songstress/testing'
import { afterEach, expect, it, vi } from 'vitest'
import { clientHost, lessonContext, onServer, PHONE, serverHost, standIn } from '../../kit/testing'
import { showsDone } from '../../kit/tree'
import { walk } from '../../kit/walk'
import { TRACKS } from '../providers/catalogue'
import { lesson } from './lesson'

// The lesson walked as a person takes it: the practice play and download
// sources run in place on a mock server, and in the app a stand-in answers
// what they answered. Registered for real, they answer Songstress with
// nothing: no audio is ever fetched.

let host: MockHost | undefined

afterEach(() => host?.remove())

const NONE = 'lesson/provider-run'
const SCALE = TRACKS[0]
const SONG = { title: 'C Major Scale', artist: 'The Practice Rooms' }
const AUDIO = 'https://playground.example/audio'

const RUNS = [
  { input: { part: 'play', method: 'resolve', args: [SCALE] } },
  { input: { part: 'download', method: 'check', args: [SONG] } },
  { input: { part: 'download', method: 'locate', args: [{ id: 'c-major', quality: 'lossless' }] } },
]

it('answers where the audio is, in place: a file to play, a file or segments to download', async () => {
  vi.resetModules()
  const runs = await onServer('provider-run', NONE, [
    ...RUNS,
    { input: { part: 'download', method: 'locate', args: [{ id: 'c-major', quality: 'high' }] } },
    { input: { part: 'download', method: 'check', args: [{ title: 'Unwritten Song', artist: 'Nobody Yet' }] } },
    { input: { part: 'play', method: 'resolve', args: [{ ...SCALE, id: 'elsewhere' }] } },
  ])
  expect(runs.map((run) => (run.outcome?.value as { answer?: unknown } | undefined)?.answer)).toEqual([
    { url: `${AUDIO}/c-major.ogg`, container: 'ogg' },
    { available: true, id: 'c-major' },
    { location: { kind: 'file', url: `${AUDIO}/c-major.flac`, container: 'flac' }, tags: { genre: 'Practice' } },
    {
      location: { kind: 'segments', container: 'm4a', initUrl: `${AUDIO}/c-major/init.mp4`, urls: [`${AUDIO}/c-major/1.m4s`, `${AUDIO}/c-major/2.m4s`] },
      tags: { genre: 'Practice' },
    },
    { available: false },
    null,
  ])
})

it('answers Songstress with nothing, whoever asks', async () => {
  vi.resetModules()
  host = await serverHost()
  await songstress.storage.set('lesson/provider-play', { on: true }, { userId: 'member' })
  for (const context of [{}, { userId: 'member' }]) {
    expect(await host.provider('play', 'playground').resolve(SCALE as NonNullable<typeof SCALE>, context)).toBeNull()
    expect(await host.provider('download', 'playground').check(SONG, context)).toEqual({ available: false })
    expect(await host.provider('download', 'playground').locate({ id: 'c-major', quality: 'lossless' }, context)).toBeNull()
  }
})

async function lessonPage(client = lessonContext('provider-play')) {
  vi.resetModules()
  const recorded = await onServer('provider-run', NONE, RUNS)
  const app = clientHost()
  host = app
  vi.resetModules()
  await import('../../client')
  standIn(app, 'provider-run', NONE, recorded)
  return app.mount('page', 'lesson', client)
}

it('is done once a track was resolved and a download checked and located, in place', async () => {
  const page = await lessonPage()
  await walk(page, lesson.test.slice(0, 4))
  expect(showsDone(page.tree)).toBe(false)
  await walk(page, lesson.test.slice(4))
  await page.unmount()
})

it('locates nothing before a check found the song, on a phone too', async () => {
  const page = await lessonPage(lessonContext('provider-play', PHONE))
  await walk(page, [{ expect: 'text', text: 'Nothing plays or downloads here: the addresses lead nowhere.' }])
  await expect(page.press('Locate it')).rejects.toThrow()
  await page.unmount()
})
