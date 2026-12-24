import type { MockHost } from 'songstress/testing'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { clientHost, lessonContext } from '../../kit/testing'
import { showsDone, wordsOf } from '../../kit/tree'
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

it('is done once the manifest failed the check, then passed it', async () => {
  const page = await host.mount('page', 'lesson', lessonContext('manifest'))
  await walk(page, lesson.test, { host })
  await page.unmount()
})

it('answers each field with the code a server gives, and keeps the codes seen', async () => {
  const page = await host.mount('page', 'lesson', lessonContext('manifest'))
  expect(wordsOf(page.tree)).toContain('A server installs it')
  await page.change('Version', '1.0')
  expect(wordsOf(page.tree)).toContain('SCHEMA_LENGTH')
  await page.change('Version', '1.0.0')
  await page.change('Hide a character in the name', true)
  expect(wordsOf(page.tree)).toContain('TEXT_UNSAFE')
  await page.change('API range', '^0.9.0')
  expect(wordsOf(page.tree)).toContain('ENGINE_UNSUPPORTED')
  expect(wordsOf(page.tree)).toContain('Seen: SCHEMA_LENGTH, TEXT_UNSAFE, ENGINE_UNSUPPORTED')
  // It passed again between the two, at 1.0.0: that finished the lesson.
  expect(showsDone(page.tree)).toBe(true)
  await page.unmount()
})
