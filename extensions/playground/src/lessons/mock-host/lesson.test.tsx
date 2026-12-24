import type { MockHost } from 'songstress/testing'
import { afterEach, expect, it, vi } from 'vitest'
import { clientHost, lessonContext, onServer, standIn } from '../../kit/testing'
import { liveWordsOf } from '../../kit/tree'
import { walk } from '../../kit/walk'
import { TEST_COMMAND } from './greet'
import { lesson } from './lesson'

// The lesson walked as a person takes it. Its command runs on the server: it is
// run on a mock server first, and in the app a stand-in answers what it did.

let host: MockHost | undefined

afterEach(() => host?.remove())

it('is done once the command ran and the test’s command was copied', async () => {
  vi.resetModules()
  const recorded = await onServer('mock-host-greet', 'lesson/mock-host', [{ input: { name: 'Ana' }, context: { source: 'code' } }])
  expect(recorded[0]?.outcome).toEqual({ value: 'Hello, Ana' })
  host = clientHost()
  vi.resetModules()
  await import('../../client')
  standIn(host, 'mock-host-greet', 'lesson/mock-host', recorded)
  const page = await host.mount('page', 'lesson', lessonContext('mock-host'))
  await walk(page, lesson.test.slice(0, 4), { host })
  expect(liveWordsOf(page.tree)).toContain('It answered "Hello, Ana"')
  expect(await page.press('Copy the test’s command')).toEqual({ type: 'copy', text: TEST_COMMAND })
  await walk(page, lesson.test.slice(5), { host })
  await page.unmount()
})
