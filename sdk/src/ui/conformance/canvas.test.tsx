import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Button, Canvas, Stack, useState, type CanvasPointer } from '../../ui'
import { find, handlerOf, stage, type Renderer, type Stage } from './harness'

// Conformance cases 57 to 61 (design section 9): a canvas in the worker,
// with a stand-in OffscreenCanvas on the global object.

/** What a stand-in canvas's 2D context was asked. */
interface Context {
  readonly kind: string
  readonly calls: string[]
  setTransform(...values: number[]): void
}

class StandIn {
  static made: StandIn[] = []
  readonly context: Context
  constructor(
    readonly width: number,
    readonly height: number,
  ) {
    this.context = { kind: '2d', calls: [], setTransform: (...values) => void this.context.calls.push(`scale ${values[0]}`) }
    StandIn.made.push(this)
  }
  getContext(kind: string) {
    return kind === '2d' ? this.context : null
  }
  transfers = 0
  transferToImageBitmap() {
    this.transfers += 1
    return { bitmap: `${this.width}x${this.height}` }
  }
}

const HELD = globalThis as { OffscreenCanvas?: unknown; postMessage?: unknown }
let on: Stage
let posted: unknown[][]
beforeEach(() => {
  on = stage()
  StandIn.made = []
  posted = []
  HELD.OffscreenCanvas = StandIn
  HELD.postMessage = (...args: unknown[]) => void posted.push(args)
})
afterEach(async () => {
  await on.end()
  delete HELD.OffscreenCanvas
  delete HELD.postMessage
})

const tick = (page: Renderer, canvas: number, at: number, frame: object) => page(null, { mount: 'page:target#1', op: 'tick', canvas, tick: at, frame })
/** A canvas's handler at `prop`, its draw by default. */
function handlerAt(tree: unknown, prop = 'draw'): number {
  const handler = find(tree, (node) => node.type === 'canvas')?.[prop] as { $handler?: number } | undefined
  if (typeof handler?.$handler !== 'number') throw new Error(`no canvas with ${prop}`)
  return handler.$handler
}
const drawOf = (tree: unknown) => handlerAt(tree)
const FRAME = { width: 100, height: 50, pixelRatio: 2, time: 0 }

describe('a canvas', () => {
  it('57. a tick calls draw with the frame, scales a 2D context by the pixel ratio, and posts one frame naming the mount, the canvas and the tick', async () => {
    const frames: unknown[] = []
    const page = on.register(() => <Canvas height={50} description="Dots" draw={(context, frame) => void frames.push([context, frame])} />)
    const first = await on.mount(page)
    const canvas = drawOf(first.tree)
    expect(await tick(page, canvas, 1, FRAME)).toEqual({ $mount: 1 })
    const [made] = StandIn.made
    expect([made?.width, made?.height, made?.context.calls]).toEqual([200, 100, ['scale 2']])
    expect(frames).toEqual([[made?.context, { width: 100, height: 50, pixelRatio: 2, time: expect.any(Number) }]])
    expect(posted).toEqual([[{ t: 'frame', mount: 'page:target#1', canvas, tick: 1, bitmap: { bitmap: '200x100' } }, [{ bitmap: '200x100' }]]])
  })

  it('58. a new size makes a new canvas, and time counts from the node’s first frame', async () => {
    vi.useFakeTimers()
    try {
      const times: number[] = []
      const page = on.register(() => <Canvas height={50} description="Dots" draw={(_context, frame) => void times.push(frame.time)} />)
      const first = await on.mount(page)
      const canvas = drawOf(first.tree)
      await tick(page, canvas, 1, FRAME)
      vi.advanceTimersByTime(40)
      await tick(page, canvas, 2, FRAME)
      vi.advanceTimersByTime(40)
      await tick(page, canvas, 3, { ...FRAME, width: 120 })
      expect(StandIn.made.map((made) => made.width)).toEqual([200, 240])
      expect(times).toEqual([0, 40, 80])
    } finally {
      vi.useRealTimers()
    }
  })

  it('59. a draw that throws posts no frame; after the third in a row it is called no more until the target renders again', async () => {
    let calls = 0
    function Fails() {
      const [n, setN] = useState(0)
      return (
        <Stack>
          <Canvas height={50} description={`Fails ${n}`} draw={() => {
            calls += 1
            throw new Error('no paint')
          }} />
          <Button title="Again" onPress={() => setN((was) => was + 1)} />
        </Stack>
      )
    }
    const page = on.register(() => <Fails />)
    const first = await on.mount(page)
    const canvas = drawOf(first.tree)
    for (let at = 1; at <= 5; at++) await tick(page, canvas, at, FRAME)
    expect([calls, posted.length]).toEqual([3, 0])
    // What each failed draw left was taken off the canvas, so the next one starts clear.
    expect(StandIn.made[0]?.transfers).toBe(3)
    expect(on.said.some((line) => line.includes('called no more until the target renders again'))).toBe(true)
    await on.event(page, handlerOf(first.tree, 'Again'), null, 1)
    await on.flush()
    await tick(page, canvas, 6, FRAME)
    expect(calls).toBe(4)
  })

  // A lost context throws from the bitmap's transfer, a frame the worker cannot post from its post: either is the
  // frame's failure, as a draw's throw is, so three in a row stop the draw and no bitmap is left open.
  it('59, again: a frame that cannot be handed over is let go, and counts as a throw', async () => {
    let calls = 0
    let open = 0
    const lost = vi.spyOn(StandIn.prototype, 'transferToImageBitmap').mockImplementation(() => {
      open += 1
      return { bitmap: 'held', close: () => void (open -= 1) }
    })
    HELD.postMessage = () => {
      throw new Error('could not clone')
    }
    try {
      const page = on.register(() => <Canvas height={50} description="Scope" draw={() => void (calls += 1)} />)
      const first = await on.mount(page)
      const canvas = drawOf(first.tree)
      for (let at = 1; at <= 2; at++) expect(await tick(page, canvas, at, FRAME)).toEqual({ $mount: 1 })
      lost.mockImplementation(() => {
        throw new Error('context lost')
      })
      for (let at = 3; at <= 4; at++) expect(await tick(page, canvas, at, FRAME)).toEqual({ $mount: 1 })
      expect([calls, open]).toEqual([3, 0])
      expect(on.said.some((line) => line.includes('called no more until the target renders again'))).toBe(true)
    } finally {
      lost.mockRestore()
    }
  })

  it('60. onPointer is told the pointer', async () => {
    const told: CanvasPointer[] = []
    const page = on.register(() => <Canvas height={50} description="Pad" draw={() => undefined} onPointer={(pointer) => void told.push(pointer)} />)
    const first = await on.mount(page)
    const pointer = handlerAt(first.tree, 'onPointer')
    const at: CanvasPointer = { kind: 'down', x: 10, y: 20, buttons: 1, pointer: 'mouse' }
    expect(await on.event(page, pointer, at, 0)).toEqual({ $mount: 1, handled: true })
    expect(told).toEqual([at])
  })

  it('61. a canvas whose node is gone draws no more', async () => {
    let calls = 0
    function Hides() {
      const [shown, setShown] = useState(true)
      return (
        <Stack>
          {shown && <Canvas height={50} description="Gone soon" draw={() => void (calls += 1)} />}
          <Button title="Hide" onPress={() => setShown(false)} />
        </Stack>
      )
    }
    const page = on.register(() => <Hides />)
    const first = await on.mount(page)
    const canvas = drawOf(first.tree)
    await tick(page, canvas, 1, FRAME)
    await on.event(page, handlerOf(first.tree, 'Hide'), null, 1)
    await on.flush()
    await tick(page, canvas, 2, FRAME)
    expect([calls, posted.length]).toEqual([1, 1])
  })

  it('makes a canvas it cannot draw once, not on every tick', async () => {
    const page = on.register(() => <Canvas height={50} context="webgl2" description="Lights" draw={() => undefined} />)
    const first = await on.mount(page)
    const canvas = drawOf(first.tree)
    for (let at = 1; at <= 3; at++) await tick(page, canvas, at, FRAME)
    expect([StandIn.made.length, posted.length]).toEqual([1, 0])
    expect(on.said.filter((line) => line.includes('cannot make a webgl2 context'))).toHaveLength(1)
  })
})
