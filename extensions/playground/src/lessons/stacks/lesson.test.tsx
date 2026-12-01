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

/** The stack the knobs set: the one holding the five friends. */
const friends = (tree: unknown) => nodesOf(tree).find((node) => node.type === 'stack' && node.direction === 'horizontal' && JSON.stringify(node).includes('Pach'))

it('is done once the gap, the align and the justify have each been changed', async () => {
  const page = await host.mount('page', 'lesson', lessonContext('stacks'))
  await walk(page, lesson.test, { host })
  expect(friends(page.tree)).toMatchObject({ gap: 'large', align: 'center', justify: 'between' })
  expect(wordsOf(page.tree)).toContain('As set now: <HStack gap="large" align="center" justify="between" />')
  await page.unmount()
})

it('draws what wrap and width say, on a phone too, and one prop alone does not finish it', async () => {
  const page = await host.mount('page', 'lesson', lessonContext('stacks', PHONE))
  await page.change('Wrap', false)
  await page.change('Button width', 'fill')
  await page.change('Gap', 'none')
  expect(friends(page.tree)).toMatchObject({ wrap: false, gap: 'none' })
  expect(nodesOf(page.tree).find((node) => node.title === 'As wide as width says')).toMatchObject({ width: 'fill' })
  await vi.waitFor(() => expect(wordsOf(page.tree)).toContain('One of three changed'))
  expect(showsDone(page.tree)).toBe(false)
  await page.unmount()
})
