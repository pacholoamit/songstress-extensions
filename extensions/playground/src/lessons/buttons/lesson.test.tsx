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

it('is done after three emphases and a start again', async () => {
  const page = await host.mount('page', 'lesson', lessonContext('buttons'))
  await walk(page, lesson.test, { host })
  expect(wordsOf(page.tree)).toContain('Three of three emphases')
  await page.unmount()
})

it('draws every state the knobs set, and starts again only above 0', async () => {
  const page = await host.mount('page', 'lesson', lessonContext('buttons'))
  expect(named(page.tree, 'Start again')?.disabled).toBe(true)
  await page.change('Disabled', true)
  await page.change('Long title', true)
  const button = named(page.tree, 'Press me to add one more to the count')
  expect(button).toMatchObject({ disabled: true })
  await expect(page.press('Press me to add one more to the count')).rejects.toThrow(/disabled/)
  await page.change('Busy', true)
  expect(wordsOf(page.tree)).toContain('As set now: <Button title="Press me to add one more to the count" icon="add" emphasis="primary" busy disabled />')
  expect(showsDone(page.tree)).toBe(false)
  await page.unmount()
})
