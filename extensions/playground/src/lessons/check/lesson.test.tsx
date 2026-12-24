import type { MockHost } from 'songstress/testing'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { clientHost, lessonContext } from '../../kit/testing'
import { wordsOf } from '../../kit/tree'
import { walk } from '../../kit/walk'
import { lesson } from './lesson'

// The lesson walked as a person takes it, on a mock app.

let host: MockHost

beforeEach(async () => {
  host = clientHost()
  vi.resetModules()
  await import('../../client')
})

afterEach(() => host.remove())

it('is done once both profiles were checked and the listing refused', async () => {
  const page = await host.mount('page', 'lesson', lessonContext('check'))
  await walk(page, lesson.test, { host })
  await page.unmount()
})

it('passes Playground under install, and names what a listing still needs', async () => {
  const page = await host.mount('page', 'lesson', lessonContext('check'))
  expect(wordsOf(page.tree).some((word) => word.startsWith('$ npx songstress check\nok    playground: songstress.playground'))).toBe(true)
  await page.change('Profile', 'listing')
  await page.change('Keep its screenshots', false)
  expect(wordsOf(page.tree).some((word) => word.includes('LISTING_FIELD_REQUIRED /screenshots'))).toBe(true)
  await page.unmount()
})
