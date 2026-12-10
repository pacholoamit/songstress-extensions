import type { MockHost } from 'songstress/testing'
import { afterEach, expect, it, vi } from 'vitest'
import { clientHost, lessonContext, PHONE } from '../../kit/testing'
import { showsDone, wordsOf } from '../../kit/tree'
import { walk } from '../../kit/walk'
import { lesson } from './lesson'

// The lesson walked as a person takes it: each badge is set in the app's own
// layer, which the mock host keeps as an app does.

let host: MockHost | undefined

afterEach(() => host?.remove())

async function lessonPage(client = lessonContext('sidebar')) {
  host = clientHost()
  vi.resetModules()
  await import('../../client')
  return host.mount('page', 'lesson', client)
}

it('sets the badge of Playground’s entry, then a dot, then none, and is done', async () => {
  const page = await lessonPage()
  await walk(page, lesson.test.slice(0, 2))
  expect((host as MockHost).surface().badges).toEqual({ playground: 3 })
  await walk(page, lesson.test.slice(2, 3))
  expect((host as MockHost).surface().badges).toEqual({ playground: 'dot' })
  expect(showsDone(page.tree)).toBe(false)
  await walk(page, lesson.test.slice(3))
  expect((host as MockHost).surface().badges).toEqual({})
  await page.unmount()
})

it('lists the entries Playground declares, on a phone too', async () => {
  const page = await lessonPage(lessonContext('sidebar', PHONE))
  const words = wordsOf(page.tree)
  expect(words).toContain('opens home, when clientCode, order 0')
  expect(words).toContain('opens practice, when ctx.practice, order 1')
  await walk(page, [{ press: 'A dot' }, { expect: 'text', text: 'The badge shows a dot' }])
  expect(showsDone(page.tree)).toBe(false)
  await page.unmount()
})
