import type { MockHost } from 'songstress/testing'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { clientHost, lessonContext } from '../../kit/testing'
import { named, showsDone, wordsOf } from '../../kit/tree'
import { walk } from '../../kit/walk'
import { counted } from './example'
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

it('is done at three, then one undone', async () => {
  const page = await host.mount('page', 'lesson', lessonContext('use-state'))
  await walk(page, lesson.test, { host })
  expect(wordsOf(page.tree)).toContain('2')
  await page.unmount()
})

it('undoes nothing at the start, and a ref counts draws without drawing', async () => {
  const page = await host.mount('page', 'lesson', lessonContext('use-state'))
  expect(named(page.tree, 'Undo')?.disabled).toBe(true)
  await expect(page.press('Undo')).rejects.toThrow(/disabled/)
  await page.press('Add one')
  const draws = wordsOf(page.tree).find((word) => word.startsWith('Drawn '))
  expect(draws).toMatch(/^Drawn \d+ times$/)
  expect(showsDone(page.tree)).toBe(false)
  await page.unmount()
})

it('reduces a count without changing the one it was given', () => {
  const start = { now: 0, before: [] }
  const one = counted(start, 'add')
  expect(one).toEqual({ now: 1, before: [0] })
  expect(start).toEqual({ now: 0, before: [] })
  expect(counted(one, 'undo')).toEqual(start)
  expect(counted(start, 'undo')).toEqual(start)
})
