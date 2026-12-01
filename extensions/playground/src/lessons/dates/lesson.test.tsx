import type { MockHost } from 'songstress/testing'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { clientHost, lessonContext } from '../../kit/testing'
import { named, showsDone, wordsOf } from '../../kit/tree'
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

it('is done at a night of the tour and at its first', async () => {
  const page = await host.mount('page', 'lesson', lessonContext('dates'))
  expect(wordsOf(page.tree)).toContain('No night chosen yet')
  await walk(page, lesson.test, { host })
  await page.unmount()
})

it('takes any day without bounds, and counts none of them', async () => {
  const page = await host.mount('page', 'lesson', lessonContext('dates'))
  await page.change('Bounds', false)
  expect(named(page.tree, 'Concert night')).not.toHaveProperty('minimum')
  await page.change('Concert night', '2027-03-01')
  expect(wordsOf(page.tree)).toContain('2027-03-01')
  expect(showsDone(page.tree)).toBe(false)
  await page.unmount()
})
