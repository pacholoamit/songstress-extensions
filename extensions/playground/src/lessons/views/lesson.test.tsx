import { type MockHost, type OpenedView, openView } from 'songstress/testing'
import { afterEach, expect, it, vi } from 'vitest'
import { runsHere } from '../../kit/catalog'
import { clientHost, lessonContext, MAC, onServer, PHONE, WEB } from '../../kit/testing'
import { showsDone, wordsOf } from '../../kit/tree'
import { walk } from '../../kit/walk'
import { LESSONS } from '../index'
import { lesson } from './lesson'
import manifest from '../../../songstress.json'
import html from './scope.html?raw'
import { weigh } from './weigh'

// The lesson walked as a person takes it. The view is held as the app's
// frame holds one, with its code, so a post reaches it as in the app; the
// command its button runs is the server's, run on a mock server, and what it
// kept reaches the lesson page as a write of server code's does.

let host: MockHost | undefined
let view: OpenedView | undefined

afterEach(() => {
  view?.close()
  view = undefined
  host?.remove()
})

async function lessonPage(client = WEB) {
  host = clientHost()
  vi.resetModules()
  await import('../../client')
  return host.mount('page', 'lesson', lessonContext('views', client))
}

it('counts the view’s presses for the member, and answers the count', async () => {
  vi.resetModules()
  const runs = await onServer('views-ping', 'lesson/views', [{ context: { source: 'code' } }, { context: { source: 'code' } }])
  expect(runs.map((run) => [run.outcome, run.kept])).toEqual([[{ value: 1 }, { pings: 1 }], [{ value: 2 }, { pings: 2 }]])
})

it('weighs a style as an app does, escapes undone', () => {
  expect(weigh('p { color: red }')).toBe('Drawn: 16 of 131072 characters of style')
  expect(weigh('input { text-security: disc }')).toBe('Refused: it dresses a field as a password box')
  expect(weigh('input { -webkit-text-\\73 ecurity: disc }')).toBe('Refused, escapes and all: it dresses a field as a password box')
})

it('is done once the view was pressed, heard a post, and a style was refused', async () => {
  const page = await lessonPage()
  expect(await page.press('Open the view')).toEqual({ type: 'navigate', to: { view: 'scope' } })
  await (host as MockHost).setStored('lesson/views', { pings: 1 })
  await walk(page, lesson.test.slice(0, 1), { host })
  // The frame, then the view's code: a post now reaches an open view.
  view = openView({ html, view: 'scope' })
  await import('./scope')
  await walk(page, lesson.test.slice(1, 4), { host })
  expect(showsDone(page.tree)).toBe(false)
  await walk(page, lesson.test.slice(4), { host })
  await page.unmount()
})

it('draws the view in an overlay beside its page, so a post reaches it while the page shows', async () => {
  // An app opens a view as a page of its own, the lesson's no longer shown; an overlay holds it beside the page.
  expect(manifest.contributes.overlays).toContainEqual(expect.objectContaining({ id: 'scope', view: 'scope', interactive: true, when: 'ctx.scope' }))
  const page = await lessonPage()
  await walk(page, [{ change: 'Draw it in an overlay', to: true }], { host })
  expect((host as MockHost).surface().context).toMatchObject({ scope: true })
  await page.unmount()
})

it('is not done by a post no view heard', async () => {
  const page = await lessonPage()
  await walk(page, [{ press: 'Post to it' }, { expect: 'text', text: 'No view is open to hear it' }], { host })
  expect(showsDone(page.tree)).toBe(false)
  await page.unmount()
})

it('runs where an app draws in-app views, and says where elsewhere', async () => {
  const found = LESSONS.find((each) => each.id === 'views')
  if (!found) throw new Error('The In-app views lesson is not listed')
  expect([WEB, MAC, PHONE].map((client) => runsHere(found, client))).toEqual([true, false, false])
  // A desktop app opens an in-app view in the browser: it says so itself, whatever the lesson's own runs say.
  expect(runsHere({ ...found, runs: { ...found.runs, mac: true } }, MAC)).toBe(false)
  const page = await lessonPage(PHONE)
  expect(wordsOf(page.tree)).toContain('In-app views draw in Chromium browsers')
  await page.unmount()
})
