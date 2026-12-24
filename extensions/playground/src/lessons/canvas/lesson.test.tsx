import type { MockHost } from 'songstress/testing'
import { afterEach, expect, it, vi } from 'vitest'
import { runsHere } from '../../kit/catalog'
import { clientHost, lessonContext, MAC, PHONE, WEB } from '../../kit/testing'
import { showsDone, wordsOf } from '../../kit/tree'
import { walk } from '../../kit/walk'
import { LESSONS } from '../index'
import { lesson } from './lesson'

// The lesson walked as a person takes it: taps reach each canvas's
// onPointer as an app sends them, and each frame is drawn on a context that
// writes down what it was asked to draw.

let host: MockHost | undefined

afterEach(() => host?.remove())

/** A context that writes down each call made of it, and keeps what was set. */
function recording() {
  const calls: string[] = []
  const context = new Proxy({ COLOR_BUFFER_BIT: 16384, SCISSOR_TEST: 3089 } as Record<string, unknown>, {
    get: (held, name: string) => (name in held ? held[name] : (...args: number[]) => void calls.push(`${name}(${args.map((arg) => Math.round(arg)).join(',')})`)),
  })
  return { calls, context }
}

async function lessonPage(client = WEB) {
  host = clientHost()
  vi.resetModules()
  await import('../../client')
  return host.mount('page', 'lesson', lessonContext('canvas', client))
}

it('draws a ring for each tap, growing and fading, and none once it is gone', async () => {
  const page = await lessonPage()
  const drawing = 'Rings that grow where you tap'
  await page.pointer(drawing, { kind: 'move', x: 5, y: 5 })
  await page.pointer(drawing, { kind: 'down', x: 40, y: 60 })
  const first = recording()
  page.draw(drawing, first.context, { time: 1000 })
  expect(first.calls).toEqual(['beginPath()', 'arc(40,60,6,0,6)', 'stroke()'])
  const later = recording()
  page.draw(drawing, later.context, { time: 1600 })
  expect(later.calls).toEqual(['beginPath()', 'arc(40,60,41,0,6)', 'stroke()'])
  const gone = recording()
  page.draw(drawing, gone.context, { time: 2200 })
  expect(gone.calls).toEqual([])
  await page.unmount()
})

it('is done after three taps on 2D and one on WebGL 2, which draws in pixels from the bottom', async () => {
  const page = await lessonPage()
  await walk(page, lesson.test.slice(0, 1))
  for (const x of [10, 20, 30]) await page.pointer('Rings that grow where you tap', { kind: 'down', x, y: 20 })
  await walk(page, lesson.test.slice(1, 3))
  expect(wordsOf(page.tree)).toContain('As set now: <Canvas context="webgl2" height={160} />')
  expect(showsDone(page.tree)).toBe(false)
  const squares = 'Squares that shrink where you tap'
  await page.pointer(squares, { kind: 'down', x: 50, y: 40, pointer: 'touch' })
  const drawn = recording()
  page.draw(squares, drawn.context, { time: 0, height: 160, pixelRatio: 2 })
  expect(drawn.calls).toEqual(['enable(3089)', 'clearColor(1,0,0,1)', 'scissor(60,200,80,80)', 'clear(16384)'])
  await walk(page, lesson.test.slice(3))
  await page.unmount()
})

it('runs where an app draws a canvas, and says where it does elsewhere', async () => {
  const found = LESSONS.find((each) => each.id === 'canvas')
  if (!found) throw new Error('The Canvas lesson is not listed')
  expect([WEB, MAC, PHONE].map((client) => runsHere(found, client))).toEqual([true, false, false])
  expect(runsHere(found, { ...MAC, capabilities: { ...MAC.capabilities, canvas: true } })).toBe(true)
  const page = await lessonPage(PHONE)
  expect(wordsOf(page.tree)).toContain('A canvas draws on the web and desktop apps')
  await page.unmount()
})
