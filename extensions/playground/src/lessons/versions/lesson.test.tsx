import { API_VERSION } from 'songstress'
import type { MockHost } from 'songstress/testing'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { clientHost, lessonContext } from '../../kit/testing'
import { wordsOf } from '../../kit/tree'
import { walk } from '../../kit/walk'
import { lesson } from './lesson'

// The lesson walked as a person takes it, on a mock app of API_VERSION.

let host: MockHost

beforeEach(async () => {
  host = clientHost()
  vi.resetModules()
  await import('../../client')
})

afterEach(() => host.remove())

it('is done once a range was run by this server, and one refused', async () => {
  const page = await host.mount('page', 'lesson', lessonContext('versions'))
  await vi.waitFor(() => expect(wordsOf(page.tree)).toContain(`${API_VERSION}, this server`))
  await walk(page, lesson.test, { host })
  await page.unmount()
})

it('reads each form of range, and says when one is not a range', async () => {
  const page = await host.mount('page', 'lesson', lessonContext('versions'))
  await vi.waitFor(() => expect(wordsOf(page.tree)).toContain(`${API_VERSION}, this server`))
  await page.change('API range', '0.1.16')
  expect(wordsOf(page.tree)).toContain('It takes 0.1.16 alone.')
  await page.change('API range', '>=1.0.0-beta.1')
  expect(wordsOf(page.tree)).toContain('It takes hosts from 1.0.0-beta.1 on.')
  await page.change('API range', '*')
  expect(wordsOf(page.tree)).toContain('Not a range')
  await page.unmount()
})
