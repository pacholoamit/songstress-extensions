import type { MockHost } from 'songstress/testing'
import { ICON_NAMES } from 'songstress/ui'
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

/** The icons the list shows, by name. */
const shown = (tree: unknown) => nodesOf(tree).flatMap((node) => (node.type === 'row' && (ICON_NAMES as readonly unknown[]).includes(node.id) ? [node.id] : []))

it('is done once the icons were searched and a name copied', async () => {
  const page = await host.mount('page', 'lesson', lessonContext('glyphs'))
  await walk(page, lesson.test.slice(0, 1), { host })
  expect(shown(page.tree)).toEqual(['heart'])
  expect(wordsOf(page.tree)).toContain('A name it knows')
  expect(await page.press('heart')).toEqual({ type: 'copy', text: 'heart' })
  await walk(page, lesson.test.slice(2), { host })
  expect(wordsOf(page.tree)).toContain('As set now: <Glyph name="heart" size="medium" tone="default" />')
  await page.unmount()
})

it('shows twelve at first, says how many more, and says so when nothing matches, on a phone too', async () => {
  const page = await host.mount('page', 'lesson', lessonContext('glyphs', PHONE))
  expect(shown(page.tree)).toHaveLength(12)
  expect(wordsOf(page.tree)).toContain(`${ICON_NAMES.length - 12} more. Type to narrow them.`)
  await page.change('Size', 'large')
  expect(nodesOf(page.tree).find((node) => node.type === 'icon' && node.name === 'add')).toMatchObject({ size: 'large' })
  await page.change('Find an icon', 'zebra')
  expect(shown(page.tree)).toEqual([])
  expect(nodesOf(page.tree).find((node) => node.type === 'list' && JSON.stringify(node).includes('search'))).toMatchObject({ items: [], empty: { title: 'No icon has that in its name', icon: 'search' } })
  expect(wordsOf(page.tree)).toContain(`0 of ${ICON_NAMES.length}`)
  expect(showsDone(page.tree)).toBe(false)
  await page.unmount()
})
