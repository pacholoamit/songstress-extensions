import type { MockHost } from 'songstress/testing'
import { readScreen } from 'songstress/ui'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { clientHost, lessonContext, PHONE, WEB } from '../../kit/testing'
import { nodesOf, showsDone } from '../../kit/tree'
import { walk } from '../../kit/walk'
import { lesson } from './lesson'
import { mixesScreen } from './screen'

// The lesson walked as a person takes it, on a mock app: its steps are the
// ones the web app's and the phones' tests take too.

let host: MockHost

beforeEach(async () => {
  host = clientHost()
  vi.resetModules()
  await import('../../client')
})

afterEach(() => host.remove())

const cards = (tree: unknown) => nodesOf(tree).filter((node) => node.type === 'card').map((node) => node.id)

it('is done once a card was pressed and a mix hidden from its menu', async () => {
  const page = await host.mount('page', 'lesson', lessonContext('shelves'))
  expect(cards(page.tree)).toEqual(['Night radio', 'Morning coffee', 'Rainy train', 'Long drive', 'Kitchen dance'])
  await walk(page, lesson.test, { host })
  expect(cards(page.tree)).toEqual(['Night radio', 'Morning coffee', 'Long drive', 'Kitchen dance'])
  await page.unmount()
})

it('holds as many cards as the knob says, long titles too, and says so once none is left, on a phone too', async () => {
  const page = await host.mount('page', 'lesson', lessonContext('shelves', PHONE))
  await page.change('Cards', 8)
  await page.change('Long titles', true)
  expect(cards(page.tree)).toHaveLength(8)
  expect(nodesOf(page.tree).find((node) => node.type === 'card')).toMatchObject({ image: { asset: 'src/lessons/images/glass.webp' }, subtitle: '12 songs' })
  await page.change('Cards', 1)
  await page.press('Hide Night radio')
  expect(nodesOf(page.tree).find((node) => node.type === 'empty')).toMatchObject({ title: 'No mixes left' })
  expect(showsDone(page.tree)).toBe(false)
  await page.unmount()
})

describe('the grid screen', () => {
  const context = { userId: 'u1', client: WEB, params: {} }

  it('answers its cards in two sections, and only what was searched', () => {
    expect(mixesScreen(context).sections.map((section) => [section.title, section.items.length])).toEqual([['For you', 4], ['More to try', 4]])
    expect(mixesScreen({ ...context, search: 'drive' }).sections).toEqual([{ title: 'For you', items: [expect.objectContaining({ id: 'Long drive' })] }])
  })

  it('answers no sections and its empty state when nothing matches, and reads as an app reads it', () => {
    expect(mixesScreen({ ...context, search: 'opera' }).sections).toEqual([])
    expect(readScreen(mixesScreen(context)).ok).toBe(true)
  })
})
