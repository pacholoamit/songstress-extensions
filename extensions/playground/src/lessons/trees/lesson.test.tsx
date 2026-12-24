import type { MockHost } from 'songstress/testing'
import { readScreen } from 'songstress/ui'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { clientHost, lessonContext, PHONE, WEB } from '../../kit/testing'
import { nodesOf, showsDone, wordsOf } from '../../kit/tree'
import { walk } from '../../kit/walk'
import { lesson } from './lesson'
import { foldersScreen } from './screen'

// The lesson walked as a person takes it, on a mock app: its steps are the
// ones the web app's and the phones' tests take too.

let host: MockHost

beforeEach(async () => {
  host = clientHost()
  vi.resetModules()
  await import('../../client')
})

afterEach(() => host.remove())

const node = (tree: unknown, id: string) => nodesOf(tree).find((found) => found.type === 'node' && found.id === id)

it('is done once the later node was opened, its nodes came, and one was pressed', async () => {
  const page = await host.mount('page', 'lesson', lessonContext('trees'))
  expect(node(page.tree, 'shared')).toMatchObject({ expandable: true })
  expect(node(page.tree, 'shared')?.open).toBeFalsy()
  await walk(page, lesson.test.slice(0, 1), { host })
  expect(node(page.tree, 'loading')).toMatchObject({ title: 'Loading', disabled: true })
  expect(wordsOf(page.tree)).toContain('Its nodes were asked for')
  await walk(page, lesson.test.slice(1), { host })
  expect(node(page.tree, 'loading')).toBeUndefined()
  expect(wordsOf(page.tree)).toContain('As set now: <TreeItem id="Night swim" title="Night swim" />')
  await page.unmount()
})

it('opens and closes the nodes it holds, with a badge and a disabled node, on a phone too', async () => {
  const page = await host.mount('page', 'lesson', lessonContext('trees', PHONE))
  expect(node(page.tree, 'music')).toMatchObject({ open: true })
  await page.change('Albums', true)
  expect(node(page.tree, 'albums')).toMatchObject({ open: true, badge: { type: 'badge', text: '2' } })
  expect(node(page.tree, 'soon')).toMatchObject({ disabled: true })
  await expect(page.press('Not out yet')).rejects.toThrow(/disabled/)
  await page.press('First light')
  expect(showsDone(page.tree)).toBe(false)
  await page.unmount()
})

describe('the tree screen', () => {
  const context = { userId: 'u1', client: WEB, params: {} }

  it('answers the top nodes, then the nodes under the one opened', () => {
    expect(foldersScreen(context).nodes.map((top) => top.type === 'node' && top.title)).toEqual(['Music', 'Shared with you'])
    expect(foldersScreen({ ...context, node: 'shared' }).nodes.map((under) => under.type === 'node' && under.title)).toEqual(['Blue hour', 'Night swim'])
  })

  it('answers no nodes for one it does not know, with its empty state, and reads as an app reads it', () => {
    const none = foldersScreen({ ...context, node: 'gone' })
    expect(none.nodes).toEqual([])
    expect(none.empty?.title).toBe('Nothing in this folder')
    expect(readScreen(foldersScreen(context)).ok).toBe(true)
  })
})
