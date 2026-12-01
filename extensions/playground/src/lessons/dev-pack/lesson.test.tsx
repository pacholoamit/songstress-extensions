import type { MockHost } from 'songstress/testing'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { clientHost, lessonContext } from '../../kit/testing'
import { named, wordsOf } from '../../kit/tree'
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

it('is done once every step was seen and a release copied', async () => {
  const page = await host.mount('page', 'lesson', lessonContext('dev-pack'))
  await walk(page, lesson.test, { host })
  await page.unmount()
})

it('tags a release of one of several by its id, and copies what it shows', async () => {
  const page = await host.mount('page', 'lesson', lessonContext('dev-pack'))
  await page.change('Step', 'release')
  await page.change('The repository holds', 'multi')
  await page.change('Version', '2.0')
  expect(named(page.tree, 'Version')?.help).toContain('VERSION_INVALID')
  await page.change('Version', '2.0.0-beta.1')
  expect(await page.press('Copy the commands')).toEqual({
    type: 'copy',
    text: 'npx songstress check\ngit tag you.night-radio@2.0.0-beta.1\ngit push origin you.night-radio@2.0.0-beta.1',
  })
  await page.change('Step', 'pack')
  expect(wordsOf(page.tree)).toContain('npx songstress pack --out dist/you.night-radio-2.0.0-beta.1.songstress')
  await page.unmount()
})
