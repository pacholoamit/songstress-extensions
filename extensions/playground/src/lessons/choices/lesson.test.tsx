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

it('is done once each of the three has been chosen from', async () => {
  const page = await host.mount('page', 'lesson', lessonContext('choices'))
  await walk(page, lesson.test, { host })
  expect(wordsOf(page.tree)).toContain('Pinned to the top of the page')
  await page.unmount()
})

it('shows the placeholder with nothing chosen, and refuses a disabled select', async () => {
  const page = await host.mount('page', 'lesson', lessonContext('choices'))
  await page.change('Nothing chosen', true)
  expect(named(page.tree, 'Order')).toMatchObject({ placeholder: 'Choose an order' })
  expect(named(page.tree, 'Order')?.value).toBeUndefined()
  expect(wordsOf(page.tree)).toContain('Your top songs of the month')
  await page.change('Disabled', true)
  await expect(page.change('Order', 'artist')).rejects.toThrow(/disabled/)
  expect(showsDone(page.tree)).toBe(false)
  await page.unmount()
})
