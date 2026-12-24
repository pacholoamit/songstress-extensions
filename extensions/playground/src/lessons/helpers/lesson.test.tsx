import type { MockHost } from 'songstress/testing'
import { afterEach, expect, it, vi } from 'vitest'
import { clientHost, lessonContext, onServer, standIn } from '../../kit/testing'
import { showsDone } from '../../kit/tree'
import { walk } from '../../kit/walk'
import { lesson } from './lesson'

// The lesson walked as a person takes it. Its command runs on the server: it
// is run on a mock server first, and in the app a stand-in answers what it did.

let host: MockHost | undefined

afterEach(() => host?.remove())

const pair = (offered: string) => ({ input: { wanted: 'So What', offered, artist: 'Miles Davis' } })

it('scores a remaster as the same song, and another title as another', async () => {
  vi.resetModules()
  const [same, other] = await onServer('helpers-score', 'lesson/helpers', [pair('So What (2009 Remaster)'), pair('Freddie Freeloader')])
  expect(same?.outcome).toMatchObject({ value: { kept: true, folded: ['so what', 'so what 2009 remaster'] } })
  expect(other?.outcome).toMatchObject({ value: { kept: false } })
  const scoreOf = (run: typeof same) => (run?.outcome?.value as { score: number } | undefined)?.score ?? -1
  expect(scoreOf(same)).toBeGreaterThanOrEqual(65)
  expect(scoreOf(other)).toBeLessThan(65)
})

it('is done once a pair that matches and a pair that does not were scored', async () => {
  vi.resetModules()
  const recorded = await onServer('helpers-score', 'lesson/helpers', [pair('So What (2009 Remaster)'), pair('Freddie Freeloader')])
  host = clientHost()
  vi.resetModules()
  await import('../../client')
  standIn(host, 'helpers-score', 'lesson/helpers', recorded)
  const page = await host.mount('page', 'lesson', lessonContext('helpers'))
  await walk(page, lesson.test.slice(0, 2), { host })
  expect(showsDone(page.tree)).toBe(false)
  await walk(page, lesson.test.slice(2), { host })
  await page.unmount()
})
