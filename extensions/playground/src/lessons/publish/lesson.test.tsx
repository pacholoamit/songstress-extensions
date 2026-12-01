import type { MockHost } from 'songstress/testing'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { clientHost, lessonContext } from '../../kit/testing'
import { nodesOf, wordsOf } from '../../kit/tree'
import { walk } from '../../kit/walk'
import { lesson } from './lesson'

// The lesson walked as a person takes it, on a mock app.

let host: MockHost

beforeEach(async () => {
  host = clientHost()
  vi.resetModules()
  await import('../../client')
})

afterEach(() => host.remove())

it('is done once the text has a heading and a list', async () => {
  const page = await host.mount('page', 'lesson', lessonContext('publish'))
  await walk(page, lesson.test, { host })
  // proseToMarkdown writes the blocks out: the list's items stay together.
  expect(wordsOf(page.tree).some((word) => word.includes('## How it works') && word.includes('- It reads what you played\n- It picks the **quiet** ones'))).toBe(true)
  await page.unmount()
})

it('draws the blocks written as prose, and reads the runs of the last line', async () => {
  const page = await host.mount('page', 'lesson', lessonContext('publish'))
  await page.change('About', 'First line.\nA [link](https://songstress.app) and `code`')
  const prose = nodesOf(page.tree).filter((node) => node.type === 'prose').at(-1)
  expect(prose?.blocks).toEqual(['First line.', 'A [link](https://songstress.app) and `code`'])
  expect(wordsOf(page.tree)).toContain('Read as a paragraph, a paragraph. Its last line runs as text, link, text, code.')
  await page.unmount()
})
