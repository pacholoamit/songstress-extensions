import type { MockHost } from 'songstress/testing'
import { readScreen } from 'songstress/ui'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { clientHost, lessonContext, PHONE, WEB } from '../../kit/testing'
import { nodesOf, showsDone } from '../../kit/tree'
import { walk } from '../../kit/walk'
import { lesson } from './lesson'
import { stationsScreen } from './screen'

// The lesson walked as a person takes it, on a mock app: its steps are the
// ones the web app's and the phones' tests take too.

let host: MockHost

beforeEach(async () => {
  host = clientHost()
  vi.resetModules()
  await import('../../client')
})

afterEach(() => host.remove())

/** The stations the list shows, by id. */
const rows = (tree: unknown) => nodesOf(tree).filter((node) => node.type === 'row' && (node.leading as { name?: string } | undefined)?.name === 'radio').map((node) => node.id)

it('is done once a row was pressed, more rows shown and the list searched', async () => {
  const page = await host.mount('page', 'lesson', lessonContext('lists'))
  expect(rows(page.tree)).toEqual(['Night radio', 'Morning coffee', 'Rainy train', 'Long drive', 'Kitchen dance'])
  await walk(page, lesson.test.slice(0, 2), { host })
  expect(rows(page.tree)).toHaveLength(10)
  await walk(page, lesson.test.slice(2), { host })
  expect(rows(page.tree)).toEqual(['First snow'])
  expect(nodesOf(page.tree).find((node) => node.id === 'First snow')).toMatchObject({ disabled: true, subtitle: 'Opens in winter' })
  await page.unmount()
})

it('keeps each row\'s switch as the rows are sorted, and says so when nothing matches, on a phone too', async () => {
  const page = await host.mount('page', 'lesson', lessonContext('lists', PHONE))
  await page.change('Follow Kitchen dance', true)
  await page.change('Order', 'name')
  expect(rows(page.tree)).toEqual(['First snow', 'Kitchen dance', 'Late study', 'Long drive', 'Morning coffee'])
  expect(nodesOf(page.tree).find((node) => node.id === 'Kitchen dance')).toMatchObject({ key: 'Kitchen dance', trailing: { type: 'switch', value: true } })
  await page.change('Search the stations', 'jazz')
  expect(rows(page.tree)).toEqual([])
  expect(nodesOf(page.tree).find((node) => node.type === 'list' && node.title === 'Stations')).toMatchObject({ empty: { title: 'No station by that name' } })
  expect(showsDone(page.tree)).toBe(false)
  await page.unmount()
})

describe('the list screen', () => {
  const context = { userId: 'u1', client: WEB, params: {} }

  it('answers five rows at a time, and the cursor of the next five', () => {
    const first = stationsScreen(context)
    expect(first.sections[0]?.items.map((row) => row.type === 'row' && row.title)).toEqual(['Night radio', 'Morning coffee', 'Rainy train', 'Long drive', 'Kitchen dance'])
    expect(first.nextCursor).toBe('5')
    const last = stationsScreen({ ...context, cursor: '10' })
    expect(last.sections[0]?.items).toHaveLength(2)
    expect(last.nextCursor).toBeUndefined()
  })

  it('answers what was searched, its empty state when nothing matches, and reads as an app reads it', () => {
    expect(stationsScreen({ ...context, search: 'Snow' }).sections[0]?.items).toHaveLength(1)
    const none = stationsScreen({ ...context, search: 'jazz' })
    expect(none.sections[0]?.items).toEqual([])
    expect(none.empty).toEqual({ title: 'No station by that name', icon: 'radio' })
    expect(readScreen(stationsScreen(context)).ok).toBe(true)
  })
})
