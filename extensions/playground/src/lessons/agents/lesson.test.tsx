import type { MockHost } from 'songstress/testing'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { clientHost, lessonContext } from '../../kit/testing'
import { showsDone } from '../../kit/tree'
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

it('is done once the line and a prompt of the person’s own were copied', async () => {
  const page = await host.mount('page', 'lesson', lessonContext('agents'))
  await walk(page, lesson.test, { host })
  await page.unmount()
})

it('copies the prompt as written, and wants an idea of the person’s own', async () => {
  const page = await host.mount('page', 'lesson', lessonContext('agents'))
  expect(await page.press('Copy the prompt')).toEqual({ type: 'copy', text: 'Make a Songstress extension that fetches synced lyrics from lrclib.net.' })
  await page.press('Copy the line')
  expect(showsDone(page.tree)).toBe(false)
  await page.change('Your idea', 'counts the songs I skip.')
  expect(await page.press('Copy the prompt')).toEqual({ type: 'copy', text: 'Make a Songstress extension that counts the songs I skip.' })
  expect(showsDone(page.tree)).toBe(true)
  await page.unmount()
})
