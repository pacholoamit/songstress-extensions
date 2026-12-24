import type { MockHost } from 'songstress/testing'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { clientHost, lessonContext } from '../../kit/testing'
import { named, showsDone } from '../../kit/tree'
import { walk } from '../../kit/walk'
import { lesson } from './lesson'

// The lesson walked as a person takes it, on a mock app, which refuses
// each call as a real app does and for the same reason.

let host: MockHost

beforeEach(async () => {
  host = clientHost()
  vi.resetModules()
  await import('../../client')
})

afterEach(() => host.remove())

it('is done once each call was refused with its own code', async () => {
  const page = await host.mount('page', 'lesson', lessonContext('errors'))
  await walk(page, lesson.test, { host })
  expect(named(page.tree, 'invalid')).toBeDefined()
  expect(named(page.tree, 'limit-exceeded')).toBeDefined()
  await page.unmount()
})

it('changes nothing: no badge is set, no file is kept, no request is answered', async () => {
  const page = await host.mount('page', 'lesson', lessonContext('errors'))
  await walk(page, lesson.test, { host })
  expect(host.surface().badges).toEqual({})
  expect(host.files()).toEqual([])
  expect(showsDone(page.tree)).toBe(true)
  await page.unmount()
})
