import type { MockHost } from 'songstress/testing'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { clientHost, lessonContext } from '../../kit/testing'
import { nodesOf, showsDone } from '../../kit/tree'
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

it('is done once a load answered and one was refused', async () => {
  const page = await host.mount('page', 'lesson', lessonContext('async'))
  await walk(page, lesson.test, { host })
  await page.unmount()
})

it('shows a skeleton while it waits, and is not done by the first load alone', async () => {
  const page = await host.mount('page', 'lesson', lessonContext('async'))
  const tried = nodesOf(page.tree)
  expect(tried.some((node) => node.type === 'skeleton')).toBe(true)
  await walk(page, [{ wait: 'on the client side', seconds: 3 }])
  expect(showsDone(page.tree)).toBe(false)
  await page.unmount()
})
