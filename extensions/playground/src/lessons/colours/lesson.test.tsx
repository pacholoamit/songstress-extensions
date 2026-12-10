import type { MockHost } from 'songstress/testing'
import { afterEach, expect, it, vi } from 'vitest'
import { clientHost, lessonContext } from '../../kit/testing'
import { showsDone } from '../../kit/tree'
import { walk } from '../../kit/walk'
import { lesson } from './lesson'

// The lesson walked as a person takes it, on a mock app.

let host: MockHost

afterEach(() => host.remove())

async function lessonPage() {
  host = clientHost()
  vi.resetModules()
  await import('../../client')
  return host.mount('page', 'lesson', lessonContext('colours'))
}

it('is done once a colour was read in three forms and one refused', async () => {
  const page = await lessonPage()
  await walk(page, lesson.test, { host })
  await page.unmount()
})

it('takes a translucent colour for a token that may be seen through', async () => {
  const page = await lessonPage()
  await walk(page, [
    { choose: 'Token', option: 'border' },
    { type: 'A colour', text: 'rgb(61 214 198 / 50%)' },
    { submit: 'A colour' },
    { expect: 'text', text: 'Read as #3dd6c680' },
    { type: 'A colour', text: 'red' },
    { submit: 'A colour' },
    { expect: 'text', text: 'Refused: not a colour a theme writes' },
  ])
  expect(showsDone(page.tree)).toBe(false)
  await page.unmount()
})
