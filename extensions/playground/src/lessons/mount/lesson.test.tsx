import type { MockHost } from 'songstress/testing'
import { afterEach, expect, it, vi } from 'vitest'
import { clientHost, lessonContext } from '../../kit/testing'
import { showsDone } from '../../kit/tree'
import { walk } from '../../kit/walk'
import { TEST_COMMAND } from './counter'
import { lesson } from './lesson'

// The lesson walked as a person takes it, on a mock app.

let host: MockHost

afterEach(() => host.remove())

async function lessonPage() {
  host = clientHost()
  vi.resetModules()
  await import('../../client')
  return host.mount('page', 'lesson', lessonContext('mount'))
}

it('is done once the counter was pressed three times and the test’s command copied', async () => {
  const page = await lessonPage()
  await walk(page, lesson.test.slice(0, 4), { host })
  expect(await page.press('Copy the test’s command')).toEqual({ type: 'copy', text: TEST_COMMAND })
  await walk(page, [{ expect: 'text', text: 'Counted 3' }, ...lesson.test.slice(5)], { host })
  await page.unmount()
})

it('is not done by two presses', async () => {
  const page = await lessonPage()
  await walk(page, [...lesson.test.slice(0, 3), lesson.test[4] ?? { expect: 'done' }], { host })
  expect(showsDone(page.tree)).toBe(false)
  await page.unmount()
})
