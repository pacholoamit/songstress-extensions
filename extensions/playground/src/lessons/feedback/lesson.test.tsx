import type { MockHost } from 'songstress/testing'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { clientHost, lessonContext, PHONE } from '../../kit/testing'
import { named, nodesOf, showsDone, wordsOf } from '../../kit/tree'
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

const first = (tree: unknown, type: string) => nodesOf(tree).find((node) => node.type === type)

it('is done once progress reached its end, loading came and went, and the callout was answered', async () => {
  const page = await host.mount('page', 'lesson', lessonContext('feedback'))
  await walk(page, lesson.test.slice(0, 3), { host })
  expect(first(page.tree, 'progress')).toMatchObject({ value: 1, label: '40 of 40 songs read' })
  expect(await page.press('Try them again')).toEqual({ type: 'toast', message: 'Lesson done', tone: 'success' })
  await walk(page, lesson.test.slice(4), { host })
  // "On. Now turn it off." went as it was turned off.
  expect(named(page.tree, 'do-2')?.subtitle).toBeUndefined()
  await page.unmount()
})

it('shows each state: loading with no end known, empty at 0, a ring, every tone, on a phone too', async () => {
  const page = await host.mount('page', 'lesson', lessonContext('feedback', PHONE))
  expect(wordsOf(page.tree)).toContain('16 songs ready to show.')
  await page.change('Loading', true)
  expect(first(page.tree, 'progress')).toMatchObject({ label: 'Reading' })
  expect(first(page.tree, 'progress')?.value).toBeUndefined()
  expect(first(page.tree, 'skeleton')).toMatchObject({ shape: 'row', count: 3 })
  await page.change('Loading', false)
  await page.change('How far', 0)
  expect(first(page.tree, 'empty')).toMatchObject({ title: 'Nothing read yet' })
  await page.change('Drawn as', 'ring')
  await page.change('Callout tone', 'danger')
  expect(first(page.tree, 'progress')).toMatchObject({ variant: 'ring', value: 0 })
  expect(first(page.tree, 'banner')).toMatchObject({ tone: 'danger', button: { title: 'Try them again' } })
  expect(showsDone(page.tree)).toBe(false)
  await page.unmount()
})
