import type { MockHost } from 'songstress/testing'
import { afterEach, expect, it, vi } from 'vitest'
import manifest from '../../../songstress.json'
import { clientHost, lessonContext, PHONE } from '../../kit/testing'
import { showsDone, wordsOf } from '../../kit/tree'
import { walk } from '../../kit/walk'
import { lesson } from './lesson'
import { TEST } from './practice'

// The lesson walked as a person takes it, on a mock app.

let host: MockHost

afterEach(() => host.remove())

async function lessonPage(client = lessonContext('required')) {
  host = clientHost()
  vi.resetModules()
  await import('../../client')
  return host.mount('page', 'lesson', client)
}

it('is done once the setting was filled in and the test’s command copied', async () => {
  const page = await lessonPage()
  await walk(page, lesson.test.slice(0, 3), { host })
  expect(showsDone(page.tree)).toBe(false)
  expect(await page.press('Copy the test’s command')).toEqual({ type: 'copy', text: TEST })
  await walk(page, [{ expect: 'done' }], { host })
  await page.unmount()
})

it('goes back to what is held once it is emptied again, on a phone too', async () => {
  const page = await lessonPage(lessonContext('required', PHONE))
  await walk(page, [{ type: 'Account', text: 'ana' }, { expect: 'text', text: 'Once it is filled in' }, { type: 'Account', text: '' }], { host })
  expect(wordsOf(page.tree)).toEqual(expect.arrayContaining(['While it is empty', 'Answers 409, needs-setup']))
  await page.unmount()
})

it('is true of Playground: no setting of its own is required', () => {
  expect(manifest.contributes.settings.filter((setting) => 'required' in setting)).toEqual([])
})
