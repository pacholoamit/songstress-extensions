import { SURFACE_CAPS, UI_CAPS } from 'songstress/ui'
import type { MockHost } from 'songstress/testing'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { clientHost, lessonContext } from '../../kit/testing'
import { wordsOf } from '../../kit/tree'
import { walk } from '../../kit/walk'
import { lesson } from './lesson'

// The lesson walked as a person takes it, on a mock app. Node has a fetch,
// and no sandbox: the test stands in the sandbox's refusal, so nothing
// leaves the machine.

let host: MockHost

beforeEach(async () => {
  vi.stubGlobal('fetch', () => Promise.reject(new TypeError('Failed to fetch')))
  host = clientHost()
  vi.resetModules()
  await import('../../client')
})

afterEach(() => {
  host.remove()
  vi.unstubAllGlobals()
})

it('is done once eval and fetch were tried and every group of limits seen', async () => {
  const page = await host.mount('page', 'lesson', lessonContext('sandbox'))
  await walk(page, lesson.test, { host })
  // Node evaluates text, which no Songstress sandbox does: the lesson says what came back, whatever it is.
  expect(wordsOf(page.tree)).toContain('eval: It ran here, and answered 2.')
  await page.unmount()
})

it('prints the SDK’s own limits as they are', async () => {
  const page = await host.mount('page', 'lesson', lessonContext('sandbox'))
  await page.change('Limits', 'tree')
  expect(wordsOf(page.tree)).toContain('nodes')
  expect(wordsOf(page.tree)).toContain(String(UI_CAPS.nodes))
  await page.change('Limits', 'state')
  expect(wordsOf(page.tree)).toContain(String(SURFACE_CAPS.badge))
  await page.unmount()
})
