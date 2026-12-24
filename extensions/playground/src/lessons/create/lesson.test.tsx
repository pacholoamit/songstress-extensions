import type { MockHost } from 'songstress/testing'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { clientHost, lessonContext } from '../../kit/testing'
import { named, showsDone, wordsOf } from '../../kit/tree'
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

it('is done once a template is chosen, an id typed and the command copied', async () => {
  const page = await host.mount('page', 'lesson', lessonContext('create'))
  await walk(page, lesson.test, { host })
  await page.unmount()
})

it('copies the command as it is shown, and releases several by their id', async () => {
  const page = await host.mount('page', 'lesson', lessonContext('create'))
  await page.change('Layout', 'multi')
  await page.change('Your id', 'ana.night-radio')
  expect(wordsOf(page.tree)).toContain('Its first release is the tag ana.night-radio@0.1.0.')
  expect(wordsOf(page.tree)).toContain('ana.night-radio/songstress.json')
  const copied = await page.press('Copy the command')
  expect(copied).toEqual({
    type: 'copy',
    text: 'npm create songstress-extension@latest night-radio -- --yes --template server --layout multi --id ana.night-radio',
  })
  await page.unmount()
})

it('holds the id to the manifest’s rule, and keeps the sample until it passes', async () => {
  const page = await host.mount('page', 'lesson', lessonContext('create'))
  await page.change('Your id', 'Night Radio')
  expect(named(page.tree, 'Your id')?.help).toContain('is not in the form asked here')
  expect(wordsOf(page.tree).some((word) => word.includes('--id you.night-radio'))).toBe(true)
  expect(showsDone(page.tree)).toBe(false)
  await page.unmount()
})
