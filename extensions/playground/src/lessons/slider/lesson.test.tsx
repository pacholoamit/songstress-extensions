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

it('is done at 0.5 of the unit range and at both ends', async () => {
  const page = await host.mount('page', 'lesson', lessonContext('slider'))
  await walk(page, lesson.test, { host })
  expect(wordsOf(page.tree)).toContain('Both ends reached')
  await page.unmount()
})

it('rounds a float as a phone sends it, and leaves the step to the app when asked', async () => {
  const page = await host.mount('page', 'lesson', lessonContext('slider'))
  await page.change('Level', Math.fround(0.1))
  expect(wordsOf(page.tree)).toContain('At 0.1')
  await page.change('Step given', false)
  expect(named(page.tree, 'Level')?.step).toBeUndefined()
  expect(wordsOf(page.tree)).toContain('As set now: <Slider label="Level" minimum={0} maximum={1} />')
  expect(showsDone(page.tree)).toBe(false)
  await page.unmount()
})
