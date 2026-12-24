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

const words = (tree: unknown) => nodesOf(tree).find((node) => node.type === 'text' && String(node.text).startsWith('Songstress draws these words'))

it('is done once the style is code, three tones were tried and the words cut to two lines', async () => {
  const page = await host.mount('page', 'lesson', lessonContext('text'))
  await walk(page, lesson.test, { host })
  expect(words(page.tree)).toMatchObject({ style: 'code', tone: 'muted', lines: 2 })
  expect(wordsOf(page.tree)).toContain('As set now: <Text style="code" tone="muted" lines={2} />')
  await page.unmount()
})

it('shows every word with no lines, draws the prose, and needs every row, on a phone too', async () => {
  const page = await host.mount('page', 'lesson', lessonContext('text', PHONE))
  expect(words(page.tree)?.lines).toBeUndefined()
  expect(nodesOf(page.tree).some((node) => node.type === 'prose' && (node.blocks as string[]).includes('- each starting with a dash.'))).toBe(true)
  await page.change('Lines', 2)
  await page.change('Tone', 'danger')
  await vi.waitFor(() => expect(wordsOf(page.tree)).toContain('Two of three tones tried'))
  expect(showsDone(page.tree)).toBe(false)
  await page.unmount()
})
