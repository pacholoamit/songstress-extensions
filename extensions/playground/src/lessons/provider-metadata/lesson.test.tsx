import { songstress } from 'songstress/server'
import type { MockHost } from 'songstress/testing'
import { afterEach, expect, it, vi } from 'vitest'
import { clientHost, lessonContext, onServer, PHONE, serverHost, standIn } from '../../kit/testing'
import { showsDone } from '../../kit/tree'
import { walk } from '../../kit/walk'
import { lesson } from './lesson'

// The lesson walked as a person takes it: the practice metadata, artwork and
// artist info sources run in place on a mock server, and in the app a
// stand-in answers what they answered. Registered for real, they answer the
// server's own asks with nothing.

let host: MockHost | undefined

afterEach(() => host?.remove())

const NONE = 'lesson/provider-run'
const ROOMS = { name: 'The Practice Rooms', songs: [], releases: [], isrcs: [] }
const CLUB = { name: 'Metronome Club', songs: [], releases: [], isrcs: [] }
const CREDIT = { text: 'Made up for Playground', license: 'CC0 1.0' }

const RUNS = [
  { input: { part: 'metadata', method: 'releases', args: ['rooms'] } },
  { input: { part: 'artwork', method: 'albumCover', args: [{ artist: 'The Practice Rooms', title: 'Scales and Arpeggios' }] } },
  { input: { part: 'artistInfo', method: 'biography', args: [ROOMS] } },
]

it('answers in place: releases, tracks, facts, a photo, a cover, a biography and similar artists', async () => {
  vi.resetModules()
  const runs = await onServer('provider-run', NONE, [
    ...RUNS,
    { input: { part: 'metadata', method: 'releaseTracks', args: ['tempo'] } },
    { input: { part: 'metadata', method: 'enrich', args: [{ title: 'Tuning Note A440', artist: 'The Practice Rooms' }] } },
    { input: { part: 'metadata', method: 'enrich', args: [{ title: 'Unwritten Song', artist: 'Nobody Yet' }] } },
    { input: { part: 'artwork', method: 'artistPhoto', args: [CLUB] } },
    { input: { part: 'artistInfo', method: 'similarArtists', args: [ROOMS, 5] } },
  ])
  const [releases, cover, biography, tracks, facts, none, photo, similar] = runs.map((run) => (run.outcome?.value as { answer?: unknown } | undefined)?.answer)
  expect(releases).toMatchObject([{ id: 'scales', kind: 'album' }])
  expect(cover).toEqual({ url: 'https://playground.example/cover/scales', credit: CREDIT })
  expect(biography).toEqual({ text: 'The Practice Rooms play every scale twice: once slowly, once in time.', language: 'en', credit: CREDIT })
  expect(tracks).toMatchObject([{ id: 'sixty' }, { id: 'one-twenty' }])
  expect(facts).toEqual({ releaseDate: '2026-12-01', genre: 'Practice' })
  expect(none).toBeNull()
  expect(photo).toEqual({ large: 'https://playground.example/photo/club', credit: CREDIT })
  expect(similar).toMatchObject([{ id: 'club' }])
})

it('answers the server’s own asks with nothing, whoever asks', async () => {
  vi.resetModules()
  host = await serverHost()
  await songstress.storage.set('lesson/provider-metadata', { on: true }, { userId: 'member' })
  for (const context of [{}, { userId: 'member' }]) {
    expect(await host.provider('metadata', 'playground').releases?.('rooms', context)).toEqual([])
    expect(await host.provider('metadata', 'playground').enrich?.({ title: 'C Major Scale', artist: 'The Practice Rooms' }, context)).toBeNull()
    expect(await host.provider('artwork', 'playground').albumCover?.({ artist: 'The Practice Rooms', title: 'Scales and Arpeggios' }, context)).toBeNull()
    expect(await host.provider('artistInfo', 'playground').biography?.(ROOMS, context)).toBeNull()
    expect(await host.provider('artistInfo', 'playground').similarArtists?.(ROOMS, 5, context)).toEqual([])
  }
})

async function lessonPage(runs = RUNS, client = lessonContext('provider-metadata')) {
  vi.resetModules()
  const recorded = await onServer('provider-run', NONE, runs)
  const app = clientHost()
  host = app
  vi.resetModules()
  await import('../../client')
  standIn(app, 'provider-run', NONE, recorded)
  return app.mount('page', 'lesson', client)
}

it('is done once releases, a cover and a biography were asked in place', async () => {
  const page = await lessonPage()
  await walk(page, lesson.test.slice(0, 4))
  expect(showsDone(page.tree)).toBe(false)
  await walk(page, lesson.test.slice(4))
  await page.unmount()
})

it('says what the biography came with, on a phone too', async () => {
  const page = await lessonPage(RUNS.slice(2), lessonContext('provider-metadata', PHONE))
  await walk(page, [{ press: 'Their biography' }, { expect: 'text', text: 'With a credit: Made up for Playground' }])
  await page.unmount()
})
