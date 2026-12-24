import type { MockHost } from 'songstress/testing'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { clientHost, lessonContext, PHONE } from '../../kit/testing'
import { nodesOf, showsDone } from '../../kit/tree'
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

type Drawn = { columns: { title: string }[]; rows: { id: string; cells: unknown[] }[]; empty?: { title: string } }
const table = (tree: unknown) => nodesOf(tree).find((node) => node.type === 'table') as unknown as Drawn

it('is done once a row was pressed and the table emptied', async () => {
  const page = await host.mount('page', 'lesson', lessonContext('tables'))
  await walk(page, lesson.test, { host })
  expect(table(page.tree).rows).toEqual([])
  expect(table(page.tree).empty).toMatchObject({ title: 'No one has listened yet' })
  await page.unmount()
})

it('draws every kind of cell, and fewer columns keeping the first, on a phone too', async () => {
  const page = await host.mount('page', 'lesson', lessonContext('tables', PHONE))
  expect(table(page.tree).rows[0]?.cells).toEqual([
    { type: 'text', text: 'Prince' },
    { type: 'badge', text: 'Listening', tone: 'success' },
    { type: 'progress', value: 0.9 },
    { type: 'time', at: '2026-11-30T13:05Z' },
    { type: 'text', text: '128' },
  ])
  await page.change('Columns', 2)
  expect(table(page.tree).columns.map((column) => column.title)).toEqual(['Who', 'Now'])
  expect(table(page.tree).rows[2]?.cells).toEqual([{ type: 'text', text: 'Edward' }, { type: 'text', text: 'Quiet' }])
  expect(showsDone(page.tree)).toBe(false)
  await page.unmount()
})
