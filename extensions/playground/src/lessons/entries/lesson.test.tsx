import { API_VERSION } from 'songstress'
import { CLIENT_HOOKS, SERVER_HOOKS } from 'songstress/manifest'
import type { MockHost } from 'songstress/testing'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { clientHost, lessonContext, PHONE } from '../../kit/testing'
import { nodesOf, showsDone, wordsOf } from '../../kit/tree'
import { walk } from '../../kit/walk'
import { lesson } from './lesson'

// The lesson walked as a person takes it, on a mock app.

let host: MockHost

/** The paragraphs a page shows: a list of names wraps in one, where a line of code would run on. */
const paragraphsOf = (tree: unknown) => nodesOf(tree).flatMap((node) => (node.type === 'prose' ? (node.blocks as string[]) : []))
const listed = (hooks: readonly string[]) => hooks.map((hook) => `\`${hook}\``).join(', ')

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
  expect(paragraphsOf(phone.tree)).toContain(listed(SERVER_HOOKS))
  await phone.change('Hooks an entry may list', 'client')
  expect(paragraphsOf(phone.tree)).toContain(listed(CLIENT_HOOKS))
  await phone.unmount()
})
