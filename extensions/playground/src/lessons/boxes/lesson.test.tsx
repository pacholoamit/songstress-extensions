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

/** The friends' boxes: those holding a name as a heading. */
const boxes = (tree: unknown) =>
  nodesOf(tree).filter((node) => node.type === 'box' && (node.children as { style?: string }[]).some((child) => child.style === 'heading'))

it('is done once each variant and two column counts have been tried', async () => {
  const page = await host.mount('page', 'lesson', lessonContext('boxes'))
  await vi.waitFor(() => expect(wordsOf(page.tree)).toContain('One of three variants seen'))
  await walk(page, lesson.test, { host })
  expect(nodesOf(page.tree).find((node) => node.type === 'grid')).toMatchObject({ columns: 3 })
  expect(boxes(page.tree).map((box) => box.variant)).toEqual(['plain', 'plain', 'plain', 'plain', 'plain'])
  await page.unmount()
})

it('draws the boxes in no card, so a card variant is a card, on a phone too', async () => {
  const page = await host.mount('page', 'lesson', lessonContext('boxes', PHONE))
  await page.change('Variant', 'card')
  const cards = nodesOf(page.tree).filter((node) => node.type === 'box' && node.variant === 'card')
  expect(cards).toHaveLength(5)
  const holdsTheGrid = (node: { type: string; variant?: unknown; children?: unknown }) => node.type === 'box' && node.variant === 'card' && nodesOf(node.children).some((inner) => inner.type === 'grid')
  expect(nodesOf(page.tree).some(holdsTheGrid)).toBe(false)
  expect(wordsOf(page.tree)).toContain('As set now: <Grid columns="auto" /> <Box variant="card" />')
  expect(showsDone(page.tree)).toBe(false)
  await page.unmount()
})
