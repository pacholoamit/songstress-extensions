import { createMockHost, type MockHost } from 'songstress/testing'
import { afterEach, expect, it, vi } from 'vitest'
import { clientHost, lessonContext, PHONE } from '../../kit/testing'
import { named, showsDone } from '../../kit/tree'
import { walk } from '../../kit/walk'
import { lesson } from './lesson'
import { findItForMe } from './find'

// The lesson walked as a person takes it, on a mock app: nothing is asked
// for. The code it shows is run on a mock server of an extension that asks
// for `library.acquire`, which Playground does not.

let host: MockHost | undefined

afterEach(() => host?.remove())

it('is done once a song of the person’s own was written and its call copied', async () => {
  host = clientHost()
  vi.resetModules()
  await import('../../client')
  const page = await host.mount('page', 'lesson', lessonContext('acquire'))
  await walk(page, lesson.test.slice(0, 2))
  expect(await page.press('Copy the call')).toEqual({
    type: 'copy',
    text: 'const ask = await songstress.library.acquire(\n  [{"title":"Naima","artist":"John Coltrane"}],\n  { userId: context.userId })',
  })
  await walk(page, lesson.test.slice(3))
  await page.unmount()
})

it('wants a title and an artist, on a phone too', async () => {
  host = clientHost()
  vi.resetModules()
  await import('../../client')
  const page = await host.mount('page', 'lesson', lessonContext('acquire', PHONE))
  await walk(page, [{ type: 'Artist', text: ' ' }, { press: 'Copy the call' }, { expect: 'text', text: 'A song needs a title and an artist' }])
  expect(showsDone(page.tree)).toBe(false)
  expect(host.calls.some((call) => call.member === 'library.acquire')).toBe(false)
  // Written whole, the hint goes with the step it was for.
  await walk(page, [{ type: 'Artist', text: 'John Coltrane' }, { press: 'Copy the call' }, { expect: 'done' }])
  expect(named(page.tree, 'do-1')?.subtitle).toBeUndefined()
  await page.unmount()
})

it('asks in the member’s name, as its shown code says, on a server that may', async () => {
  host = createMockHost({ side: 'server', manifest: { permissions: { 'library.acquire': {} } } })
  expect(await findItForMe({ title: 'So What', artist: 'Miles Davis' }, 'member')).toBe('mock-job-1')
  expect(host.library.asked).toMatchObject([{ userId: 'member', songs: [{ title: 'So What', artist: 'Miles Davis' }] }])
})
