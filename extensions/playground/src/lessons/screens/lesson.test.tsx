import type { JsonValue } from 'songstress'
import { songstress } from 'songstress/server'
import type { MockHost } from 'songstress/testing'
import { afterEach, expect, it, vi } from 'vitest'
import { clientHost, lessonContext, serverHost } from '../../kit/testing'
import { nodesOf, showsDone, wordsOf } from '../../kit/tree'
import { walk } from '../../kit/walk'
import { lesson } from './lesson'

// The lesson walked as a person takes it. The practice page is a server page:
// each kind is opened on a mock server, the list taken to its end as the app
// does when the person reaches it, and what the renderer kept reaches the
// lesson page, as a write of server code's does, when the person comes back.

let host: MockHost | undefined

afterEach(() => host?.remove())

const BACK = { type: 'navigate', to: { page: 'lesson', params: { lesson: 'screens' } } }
const kept = () => songstress.storage.get<JsonValue>('lesson/screens', { userId: 'member' })

/** A kind opened on the mock server: what the person sees first, where its first item leads, and what was kept. */
async function open(kind: string, more = false) {
  const page = await (host as MockHost).mount('page', 'screen', { params: { lesson: 'screens', kind } })
  const first = wordsOf(page.tree)
  const back = await page.press('Back to the lesson')
  if (more) await page.rerender({ cursor: '5' })
  return { first, more: wordsOf(page.tree), back, kept: await kept() }
}

async function onTheServer() {
  vi.resetModules()
  host = await serverHost()
  const list = await open('list', true)
  const grid = await open('grid')
  const tree = await open('tree')
  host.remove()
  return { list, grid, tree }
}

it('answers each kind with a way back first, and the next rows of a list for its cursor', async () => {
  const { list, grid, tree } = await onTheServer()
  expect(list.first.slice(0, 3)).toEqual(['Back to the lesson', 'Night radio', 'Morning coffee'])
  expect(list.more).toContain('Slow Sunday')
  expect(list.more).not.toContain('Back to the lesson')
  for (const kind of [list, grid, tree]) expect(kind.back).toEqual(BACK)
  expect(grid.first[0]).toBe('Back to the lesson')
  expect(tree.first[0]).toBe('Back to the lesson')
  expect(list.kept).toEqual({ as: ['page'], kinds: ['list'], more: true })
  expect(tree.kept).toEqual({ as: ['page'], kinds: ['list', 'grid', 'tree'], more: true })
})

it('opens the nodes under a folder with no way back among them', async () => {
  vi.resetModules()
  host = await serverHost()
  const page = await host.mount('page', 'screen', { params: { lesson: 'screens', kind: 'tree' }, node: 'music' })
  expect(nodesOf(page.tree).filter((node) => node.type === 'node').map((node) => node.title)).toEqual(['Albums'])
})

it('is done once three kinds were opened and the list gave more rows', async () => {
  const { list, grid, tree } = await onTheServer()
  host = clientHost()
  vi.resetModules()
  await import('../../client')
  const page = await host.mount('page', 'lesson', lessonContext('screens'))
  expect(await page.press('Open it')).toEqual({ type: 'navigate', to: { page: 'screen', params: { lesson: 'screens', kind: 'list' } } })
  await host.setStored('lesson/screens', list.kept)
  await walk(page, [{ choose: 'Kind', option: 'Grid' }, { press: 'Open it' }], { host })
  await host.setStored('lesson/screens', grid.kept)
  expect(showsDone(page.tree)).toBe(false)
  await walk(page, [{ choose: 'Kind', option: 'Tree' }, { press: 'Open it' }], { host })
  await host.setStored('lesson/screens', tree.kept)
  await walk(page, lesson.test.slice(-2), { host })
  await page.unmount()
})
