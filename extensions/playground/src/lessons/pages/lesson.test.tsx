import type { JsonValue } from 'songstress'
import { songstress } from 'songstress/server'
import type { MockHost } from 'songstress/testing'
import { afterEach, expect, it, vi } from 'vitest'
import { clientHost, lessonContext, PHONE, serverHost } from '../../kit/testing'
import { showsDone, wordsOf } from '../../kit/tree'
import { walk } from '../../kit/walk'
import { lesson } from './lesson'

// The lesson walked as a person takes it. The practice page is a server page:
// it is opened on a mock server, as a page and then as a sheet, and what its
// renderer kept for the member reaches the lesson page as a write of server
// code's does, between the presses that opened it.

let host: MockHost | undefined

afterEach(() => host?.remove())

const BACK = { type: 'navigate', to: { page: 'lesson', params: { lesson: 'pages' } } }

/** The practice page, opened on a mock server with these params: what it shows, what its button does, and what its
 * renderer kept for the member. */
async function opened(as: string): Promise<{ words: string[]; back: unknown; kept: JsonValue | undefined }> {
  const page = await (host as MockHost).mount('page', 'screen', { params: { lesson: 'pages', as } })
  const words = wordsOf(page.tree)
  const back = words.includes('Back to the lesson') ? await page.press('Back to the lesson') : undefined
  return { words, back, kept: await songstress.storage.get('lesson/pages', { userId: 'member' }) }
}

/** The two openings, on the server. */
async function onTheServer() {
  vi.resetModules()
  host = await serverHost()
  const asPage = await opened('page')
  const asSheet = await opened('sheet')
  host.remove()
  return { asPage, asSheet }
}

it('says what its renderer was told, and the way back that fits how it was opened', async () => {
  const { asPage, asSheet } = await onTheServer()
  expect(asPage.words).toEqual(['Opened with these params', 'lesson: pages\nas: page', 'Drawn by the server for web', 'Back to the lesson'])
  expect(asPage.back).toEqual(BACK)
  expect(asPage.kept).toEqual({ as: ['page'], kinds: ['detail'], more: false })
  expect(asSheet.words).toContain('Close this sheet to go back.')
  expect(asSheet.back).toBeUndefined()
  expect(asSheet.kept).toEqual({ as: ['page', 'sheet'], kinds: ['detail'], more: false })
})

it('is done once the page was opened as a page and as a sheet, by an action and by code', async () => {
  const { asPage, asSheet } = await onTheServer()
  host = clientHost()
  vi.resetModules()
  await import('../../client')
  const page = await host.mount('page', 'lesson', lessonContext('pages'))
  expect(await page.press('Open as a page')).toEqual({ type: 'navigate', to: { page: 'screen', params: { lesson: 'pages', as: 'page' } } })
  await host.setStored('lesson/pages', asPage.kept)
  await vi.waitFor(() => expect(wordsOf(page.tree)).toContain('The renderer was opened as: page'))
  expect(showsDone(page.tree)).toBe(false)
  // The app counts a press of the extension's as one; the mock is told so.
  host.press()
  await walk(page, [{ press: 'Open as a sheet' }], { host })
  // Both openings, as the app carried them out: the press's action, then the code's ui.navigate.
  expect(host.navigated).toEqual([
    { page: 'screen', params: { lesson: 'pages', as: 'page' } },
    { page: 'screen', params: { lesson: 'pages', as: 'sheet' } },
  ])
  await host.setStored('lesson/pages', asSheet.kept)
  await walk(page, lesson.test.slice(3), { host })
  await page.unmount()
})

it('keeps what was seen when the lesson opens again, on a phone too', async () => {
  host = clientHost()
  vi.resetModules()
  await import('../../client')
  await host.setStored('lesson/pages', { as: ['page', 'sheet'] })
  const page = await host.mount('page', 'lesson', lessonContext('pages', PHONE))
  await walk(page, lesson.test.slice(3), { host })
  await page.unmount()
})
