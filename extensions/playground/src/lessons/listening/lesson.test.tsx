import type { Song } from 'songstress/client'
import type { MockHost, MockHostOptions } from 'songstress/testing'
import { afterEach, expect, it, vi } from 'vitest'
import { clientHost, lessonContext, PHONE } from '../../kit/testing'
import { showsDone, wordsOf } from '../../kit/tree'
import { walk } from '../../kit/walk'
import { lesson } from './lesson'

// The lesson walked as a person takes it, on a mock app whose member has
// listened: their top artists, their plays, and what they play now.

let host: MockHost | undefined

afterEach(() => host?.remove())

const SONG: Song = { id: 's1', title: 'Purple Rain', artist: 'Prince' }
const PLAYS = Array.from({ length: 7 }, (_, at) => ({
  userId: 'member',
  song: { ...SONG, id: `s${at + 1}`, title: `Song ${at + 1}` },
  playedAt: `2026-12-0${9 - at}T20:00:00Z`,
}))
const LISTENED: MockHostOptions['library'] = {
  top: { member: { artist: [{ kind: 'artist', name: 'Prince', plays: 12, minutes: 50 }] } },
  plays: PLAYS,
  now: { member: { song: SONG, playing: true, startedAt: '2026-12-10T20:00:00Z', device: 'Web' } },
}

async function lessonPage(library: MockHostOptions['library'] = LISTENED, client = lessonContext('listening')) {
  host = clientHost({ library })
  vi.resetModules()
  await import('../../client')
  return host.mount('page', 'lesson', client)
}

it('is done once the top artists answered for a second period', async () => {
  const page = await lessonPage()
  await walk(page, [...lesson.test.slice(0, 1), { expect: 'text', text: '12 plays, 50 minutes' }, { expect: 'text', text: 'Playing now: Purple Rain, on Web' }])
  expect(showsDone(page.tree)).toBe(false)
  await walk(page, lesson.test.slice(1))
  expect((host as MockHost).calls.filter((call) => call.member === 'listening.top').map((call) => call.args[1])).toEqual([
    { period: 'week', limit: 5 },
    { period: 'year', limit: 5 },
  ])
  await page.unmount()
})

it('reads older plays from where the last page ended', async () => {
  const page = await lessonPage(LISTENED, lessonContext('listening', PHONE))
  await walk(page, [{ expect: 'text', text: 'Song 5' }, { press: 'Older plays' }, { expect: 'text', text: 'Song 7' }])
  expect(wordsOf(page.tree)).not.toContain('Older plays')
  await page.unmount()
})

it('says nothing plays while the member listens privately', async () => {
  const page = await lessonPage({ ...LISTENED, privately: ['member'] })
  await walk(page, [{ expect: 'text', text: 'Nothing plays now, or you listen privately' }])
  await page.unmount()
})

it('asks for the member’s yes, never shows an error, when they have not given it', async () => {
  const page = await lessonPage({ ...LISTENED, yes: { member: [] } })
  await walk(page, [{ expect: 'text', text: 'This lesson needs your yes' }])
  expect(wordsOf(page.tree).join(' ')).toContain('Show your own top artists and recent plays')
  await page.unmount()
})
