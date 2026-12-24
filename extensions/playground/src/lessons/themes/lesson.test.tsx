import type { MockHost } from 'songstress/testing'
import { afterEach, expect, it, vi } from 'vitest'
import { clientHost, lessonContext } from '../../kit/testing'
import { liveWordsOf, showsDone } from '../../kit/tree'
import { walk } from '../../kit/walk'
import { PRACTICE } from './example'
import { lesson } from './lesson'

// The lesson walked as a person takes it, on a mock app: a theme picked in
// Settings ▸ Appearance is the hook the app tells.

let host: MockHost

afterEach(() => host.remove())

it('reads its theme file as valid, and shows the dark look in its one form', async () => {
  host = clientHost()
  vi.resetModules()
  await import('../../client')
  const page = await host.mount('page', 'lesson', lessonContext('themes'))
  expect(liveWordsOf(page.tree)).toEqual(expect.arrayContaining(['Valid', 'The theme schema', '#0b1517 #e8f6f4 #3dd6c6', 'dark, light, both']))
  await page.unmount()
})

it('is done once the practice theme showed, then another look', async () => {
  host = clientHost()
  vi.resetModules()
  await import('../../client')
  const page = await host.mount('page', 'lesson', lessonContext('themes'))
  const app = {
    'pick playground theme': () => host.emit('onAppearanceChange', { scheme: 'dark', theme: PRACTICE }),
    'pick own theme': () => host.emit('onAppearanceChange', { scheme: 'dark', theme: 'songstress' }),
  }
  await walk(page, lesson.test.slice(0, 3), { host, app })
  expect(showsDone(page.tree)).toBe(false)
  await walk(page, [...lesson.test.slice(3, 4), { expect: 'text', text: 'Showing Songstress’s own look, dark' }, ...lesson.test.slice(4)], { host, app })
  await page.unmount()
})

it('hears the looks picked in Settings ▸ Appearance, the lesson’s page not shown', async () => {
  host = clientHost()
  vi.resetModules()
  await import('../../client')
  const page = await host.mount('page', 'lesson', lessonContext('themes'))
  // The person leaves the lesson for Settings ▸ Appearance: its page is no longer shown.
  await page.unmount()
  await host.emit('onAppearanceChange', { scheme: 'dark', theme: PRACTICE })
  await host.emit('onAppearanceChange', { scheme: 'light', theme: 'songstress' })
  const back = await host.mount('page', 'lesson', lessonContext('themes'))
  await walk(back, [{ expect: 'text', text: 'Showing Songstress’s own look, light' }, { expect: 'done' }])
  await back.unmount()
})
