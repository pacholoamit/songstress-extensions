import { API_VERSION } from 'songstress'
import type { MockHost } from 'songstress/testing'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { clientHost, lessonContext, PHONE } from '../../kit/testing'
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

it('is done once the app has said what it is', async () => {
  const page = await host.mount('page', 'lesson', lessonContext('entries'))
  await walk(page, lesson.test, { host })
  expect(wordsOf(page.tree)).toContain(API_VERSION)
  expect(wordsOf(page.tree)).toContain('client')
  await page.unmount()
})

it('keeps the apps it was opened in, and lists the hooks of each side', async () => {
  const page = await host.mount('page', 'lesson', lessonContext('entries'))
  await vi.waitFor(() => expect(wordsOf(page.tree)).toContain('Opened in the web app'))
  await page.unmount()
  const phone = await host.mount('page', 'lesson', lessonContext('entries', PHONE))
  await vi.waitFor(() => expect(wordsOf(phone.tree)).toContain('Opened in the web app and an iPhone or iPad'))
  expect(showsDone(phone.tree)).toBe(false)
  expect(wordsOf(phone.tree).some((word) => word.startsWith('onPlay, onScrobble'))).toBe(true)
  await phone.change('Hooks an entry may list', 'client')
  expect(wordsOf(phone.tree).some((word) => word.startsWith('onPlay, onPause'))).toBe(true)
  await phone.unmount()
})
