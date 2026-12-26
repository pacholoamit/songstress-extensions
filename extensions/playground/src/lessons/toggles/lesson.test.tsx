import type { MockHost } from 'songstress/testing'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { clientHost, lessonContext } from '../../kit/testing'
import { named, showsDone } from '../../kit/tree'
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

it('is done once each control has been on and off', async () => {
  const page = await host.mount('page', 'lesson', lessonContext('toggles'))
  await walk(page, lesson.test, { host })
  expect([named(page.tree, 'do-1')?.subtitle, named(page.tree, 'do-2')?.subtitle]).toEqual(['On and off seen', 'On and off seen'])
  await page.unmount()
})

it('holds the checkbox back until the switch is on, and draws the long label and no help', async () => {
  const page = await host.mount('page', 'lesson', lessonContext('toggles'))
  await expect(page.change('Only loved songs', true)).rejects.toThrow(/disabled/)
  await page.change('Help line', false)
  await page.change('Long label', true)
  const control = named(page.tree, 'Send each song I finish to my listening history on the other service')
  expect(control).toMatchObject({ type: 'switch', value: false })
  expect(control?.help).toBeUndefined()
  await page.change('Send each song I finish to my listening history on the other service', true)
  expect(showsDone(page.tree)).toBe(false)
  await page.unmount()
})
