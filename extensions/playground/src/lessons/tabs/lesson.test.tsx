import type { MockHost } from 'songstress/testing'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { clientHost, lessonContext, PHONE } from '../../kit/testing'
import { nodesOf, showsDone, wordsOf } from '../../kit/tree'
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

const tabs = (tree: unknown) => nodesOf(tree).find((node) => node.type === 'tabs' && JSON.stringify(node).includes('songs')) as { tabs: { id: string; title: string }[]; value?: string } | undefined

it('is done once every tab has been opened and the collapsible folded', async () => {
  const page = await host.mount('page', 'lesson', lessonContext('tabs'))
  await vi.waitFor(() => expect(wordsOf(page.tree)).toContain('One of three tabs opened'))
  await walk(page, lesson.test, { host })
  expect(tabs(page.tree)?.value).toBe('artists')
  expect(nodesOf(page.tree).find((node) => node.type === 'collapsible')).toMatchObject({ title: 'Credits', open: false })
  await page.unmount()
})

it('counts the tabs shown, six at most, and draws long titles, on a phone too', async () => {
  const page = await host.mount('page', 'lesson', lessonContext('tabs', PHONE))
  await page.press('Albums')
  await page.change('Tabs', 6)
  await page.change('Long titles', true)
  expect(tabs(page.tree)?.tabs.map((tab) => tab.id)).toEqual(['songs', 'albums', 'artists', 'playlists', 'genres', 'radio'])
  expect(tabs(page.tree)?.tabs.every((tab) => tab.title.length <= 40)).toBe(true)
  await vi.waitFor(() => expect(wordsOf(page.tree)).toContain('Two of six tabs opened'))
  expect(showsDone(page.tree)).toBe(false)
  await page.unmount()
})
