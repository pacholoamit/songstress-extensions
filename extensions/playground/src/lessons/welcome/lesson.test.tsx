import type { MockHost } from 'songstress/testing'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { clientHost, lessonContext } from '../../kit/testing'
import { showsDone, wordsOf } from '../../kit/tree'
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

it('is done once each part of the manifest has been opened', async () => {
  const page = await host.mount('page', 'lesson', lessonContext('welcome'))
  await vi.waitFor(() => expect(wordsOf(page.tree)).toContain('One of three seen'))
  await walk(page, lesson.test, { host })
  await vi.waitFor(() => expect(wordsOf(page.tree)).toContain('All three of three seen'))
  await page.unmount()
})

it('shows the parts of the manifest it is given, not a copy', async () => {
  const manifest = (await import('../../../songstress.json')).default
  const page = await host.mount('page', 'lesson', lessonContext('welcome'))
  await vi.waitFor(() => expect(wordsOf(page.tree).some((word) => word.includes(`"id": "${manifest.id}"`))).toBe(true))
  await page.change('Part of the manifest', 'code')
  expect(wordsOf(page.tree).some((word) => word.includes(manifest.entry.client))).toBe(true)
  expect(showsDone(page.tree)).toBe(false)
  await page.unmount()
})
