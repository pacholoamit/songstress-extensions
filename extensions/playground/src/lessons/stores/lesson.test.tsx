import type { MockHost } from 'songstress/testing'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { clientHost, lessonContext } from '../../kit/testing'
import { named, wordsOf } from '../../kit/tree'
import { walk } from '../../kit/walk'
import { lesson } from './lesson'

// The lesson walked as a person takes it, on a mock app: its steps are the
// ones the web app's and the phones' tests take too.

let host: MockHost

beforeEach(async () => {
  host = clientHost()
  vi.resetModules()
  await import('../../client')
})

afterEach(() => host.remove())

it('is done once a song was added and skipped to, both parts agreeing', async () => {
  const page = await host.mount('page', 'lesson', lessonContext('stores'))
  await walk(page, lesson.test, { host })
  await page.unmount()
})

it('keeps the queue while the page goes and comes back, and fills up', async () => {
  const first = await host.mount('page', 'lesson', lessonContext('stores'))
  await first.press('Add a song')
  await first.unmount()
  const again = await host.mount('page', 'lesson', lessonContext('stores'))
  expect(wordsOf(again.tree)).toContain('Up next: Blue in Green, All Blues')
  for (let added = 0; added < 3; added++) await again.press('Add a song')
  expect(named(again.tree, 'The queue is full')).toMatchObject({ disabled: true })
  await again.press('Start over')
  expect(wordsOf(again.tree)).toContain('Up next: Blue in Green')
  await again.unmount()
})
