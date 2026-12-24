import type { MockHost } from 'songstress/testing'
import { afterEach, expect, it, vi } from 'vitest'
import { clientHost, lessonContext } from '../../kit/testing'
import { showsDone } from '../../kit/tree'
import { walk } from '../../kit/walk'
import { lesson } from './lesson'
import { commandFor } from './tests'

// The lesson walked as a person takes it, on a mock app.

let host: MockHost

afterEach(() => host.remove())

it('is done once the command for each part’s test was copied', async () => {
  host = clientHost()
  vi.resetModules()
  await import('../../client')
  const page = await host.mount('page', 'lesson', lessonContext('test-server'))
  expect(await page.press('Copy the test’s command')).toEqual({ type: 'copy', text: commandFor('job') })
  expect(showsDone(page.tree)).toBe(false)
  await walk(page, lesson.test.slice(1), { host })
  await page.unmount()
})
