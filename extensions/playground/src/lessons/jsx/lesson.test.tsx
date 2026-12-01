import type { MockHost } from 'songstress/testing'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { clientHost, lessonContext, PHONE } from '../../kit/testing'
import { showsDone, wordsOf } from '../../kit/tree'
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

it('is done once the greeting is given a name of the person\'s own', async () => {
  const page = await host.mount('page', 'lesson', lessonContext('jsx'))
  expect(wordsOf(page.tree)).toContain('Hello, Prince')
  await walk(page, lesson.test, { host })
  await page.unmount()
})

it('draws the element, the hand-written node and the jsx() call side by side, on a phone too', async () => {
  const page = await host.mount('page', 'lesson', lessonContext('jsx', PHONE))
  const words = wordsOf(page.tree)
  expect(words).toContain('A node written by hand, as a plain object')
  expect(words).toContain('An element made by calling jsx()')
  expect(words).toContain('As set now: <Greeting name="Prince" />')
  await page.change('Name', '  ')
  expect(wordsOf(page.tree)).toContain('Hello')
  expect(showsDone(page.tree)).toBe(false)
  await page.unmount()
})
