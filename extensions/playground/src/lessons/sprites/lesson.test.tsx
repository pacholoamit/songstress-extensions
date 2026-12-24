import type { MockHost } from 'songstress/testing'
import { spriteRuns } from 'songstress/ui'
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

const sprites = (tree: unknown) => nodesOf(tree).filter((node) => node.type === 'sprite')

it('is done once the wave has run to its end and a sprite was held still', async () => {
  const page = await host.mount('page', 'lesson', lessonContext('sprites'))
  await walk(page, lesson.test, { host })
  expect(sprites(page.tree)[0]).toMatchObject({ row: 0, playing: false })
  expect(wordsOf(page.tree)).toContain('As set now: <Sprite row={0} frames={6} playing={false} />')
  await page.unmount()
})

it('plays a wave that goes on to idle and fits the sheet, each move a row, on a phone too', async () => {
  const page = await host.mount('page', 'lesson', lessonContext('sprites', PHONE))
  const wave = sprites(page.tree)[1]
  expect(wave).toMatchObject({ source: { asset: 'assets/sprite.webp' }, row: 3, loop: false, then: { row: 0, durations: [280, 180, 180, 180, 180, 320] } })
  const runs = spriteRuns(wave as never, { width: 1536, height: 1872 })
  expect(runs?.first.durationMs).toBe(667)
  expect(runs?.then?.durationMs).toBe(1320)
  await page.change('Move', 'run')
  await page.change('Loop', false)
  expect(sprites(page.tree)[0]).toMatchObject({ row: 7, frames: 6, loop: false })
  expect(showsDone(page.tree)).toBe(false)
  await page.unmount()
})
