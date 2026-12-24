import type { MockHost } from 'songstress/testing'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { clientHost, lessonContext } from '../../kit/testing'
import { named, showsDone, wordsOf } from '../../kit/tree'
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

it('is done once a name is kept and a search typed', async () => {
  const page = await host.mount('page', 'lesson', lessonContext('text-input'))
  await walk(page, lesson.test, { host })
  await page.unmount()
})

it('keeps a name of several lines with its button, counts to the limit, and says when no song matches', async () => {
  const page = await host.mount('page', 'lesson', lessonContext('text-input'))
  await page.change('Most characters', '20')
  await page.change('Several lines', true)
  expect(named(page.tree, 'Playlist name')).toMatchObject({ multiline: true, maxLength: 20 })
  await page.change('Playlist name', 'Rain\nand trains')
  expect(named(page.tree, 'Playlist name')?.help).toBe('15 of 20')
  await page.press('Keep it')
  expect(wordsOf(page.tree)).toContain('Kept as Rain\nand trains')
  await page.change('Search songs', 'zz')
  expect(wordsOf(page.tree)).toContain('No song by that name')
  expect(showsDone(page.tree)).toBe(false)
  await page.unmount()
})
