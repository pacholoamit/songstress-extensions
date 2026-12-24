import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { VIEW_CAPS } from '../ui/viewContract'
import { createMockHost } from '../testing/host'
import { openView, type OpenedView } from '../testing/views'
import { VIEW_START } from './port'

// songstress/view's runtime, held as the app's frame holds a view
// (songstress/testing's openView): what the code changes reaches the frame as
// patches within its caps, and the frame's events and ticks reach the code.

const HTML = '<p id="count">0</p><button id="add">Add</button><input id="name"><canvas id="scope"></canvas><img id="art">'

let view: OpenedView
const load = async () => {
  vi.resetModules()
  return import('../view')
}

beforeEach(() => {
  view = openView({ html: HTML, view: 'scope', params: { from: 'test' }, size: { width: 320, height: 200 } })
})
afterEach(() => view.close())

describe('songstress/view', () => {
  it('hands the code the frame’s start, and keeps it current', async () => {
    const { viewState } = await load()
    expect(viewState()).toMatchObject({ view: 'scope', params: { from: 'test' }, size: { width: 320, height: 200 }, reducedMotion: false, canvas: true })
    await view.send({ type: 'resize', width: 400, height: 300 })
    await view.send({ type: 'motion', reduced: true })
    expect(viewState()).toMatchObject({ size: { width: 400, height: 300 }, reducedMotion: true })
  })

  it('knows where it is from the code’s first statement, as the app’s frame leaves its start', async () => {
    // As in the app: no test's frame, the start left before the code runs, its message still on its way.
    view.close()
    const slot = globalThis as { [VIEW_START]?: unknown }
    slot[VIEW_START] = { t: 'view', view: 'scope', params: { from: 'app' }, size: { width: 960, height: 540 }, theme: { mode: 'light', tokens: {} }, reducedMotion: true, canvas: true }
    try {
      const { viewState } = await load()
      expect(viewState()).toEqual({ view: 'scope', params: { from: 'app' }, size: { width: 960, height: 540 }, theme: { mode: 'light', tokens: {} }, reducedMotion: true, canvas: true })
    } finally {
      delete slot[VIEW_START]
    }
  })

  it('sends what the code changes as one patch, the newest of each part standing', async () => {
    const { on, update } = await load()
    let count = 0
    on('click', (event) => {
      if (event.id !== 'add') return
      count += 1
      update('count', { text: String(count), class: 'big' })
      update('count', { text: String(count * 10) })
      update('art', { image: { cover: 'album', id: '4uLU6hMCjMI75M1A2tKUQC' } })
    })
    await view.click('add')
    expect(view.patches).toEqual([
      [
        ['count', 'text', '10'],
        ['count', 'class', 'big'],
        ['art', 'image', { cover: 'album', id: '4uLU6hMCjMI75M1A2tKUQC' }],
      ],
    ])
    expect(view.element('count')).toEqual({ text: '10', class: 'big' })
    expect(() => view.element('nothing')).toThrow(/no element/)
  })

  it('splits what is more than a patch holds over its flushes, so the frame never refuses it', async () => {
    const { update } = await load()
    for (let at = 0; at <= VIEW_CAPS.patchOps; at += 1) update(`line-${at}`, { hidden: true })
    await new Promise((resolve) => setTimeout(resolve, 40))
    expect(view.patches.map((patch) => patch.length)).toEqual([VIEW_CAPS.patchOps, 1])
  })

  // The review of Phase C, I1: the frame counts ids as well as texts, and patches a second, and its count is
  // the contract. openView holds a patch to both, as the frame does.
  it('updates a hundred rows of a thousand characters at once, every patch within the frame’s count', async () => {
    const { update } = await load()
    const ids = Array.from({ length: 100 }, (_, n) => `row-${String(n).padStart(3, '0')}-title`)
    for (const id of ids) update(id, { text: 'x'.repeat(1000) })
    await new Promise((resolve) => setTimeout(resolve, 60))
    expect(view.patches.flat().map(([id]) => id)).toEqual(ids)
    expect(view.patches.length).toBe(2)
  })

  it('sets a thousand rows thirty times a second for a second within the frame’s pace, the newest standing', async () => {
    const { update } = await load()
    const started = Date.now()
    let round = 0
    while (Date.now() - started < 1000) {
      round += 1
      for (let n = 0; n < 1000; n += 1) update(`r${n}`, { text: String(round) })
      await new Promise((resolve) => setTimeout(resolve, 33))
    }
    await new Promise((resolve) => setTimeout(resolve, 200))
    // No flood thrown, and every row ends at the last round.
    const last = new Map(view.patches.flat().map(([id, , value]) => [id, value]))
    expect(last.size).toBe(1000)
    expect([...last.values()].every((value) => value === String(round))).toBe(true)
  })

  it('hears the person’s typing and what client code posts', async () => {
    const { on } = await load()
    const heard: unknown[] = []
    on('input', (event) => heard.push(['input', event.value]))
    on('change', (event) => heard.push(['change', event.value]))
    on('message', (event) => heard.push(['message', event.data]))
    await view.type('name', 'Prince')
    const host = createMockHost({ side: 'client' })
    const { songstress } = await import('../client')
    expect(await songstress.ui.views.post('scope', { title: 'So What' })).toBe(true)
    expect(await songstress.ui.views.post('other', {})).toBe(false)
    // What the app refuses to carry, it refuses with a code: a message over the size, or one that is no JSON.
    await expect(songstress.ui.views.post('scope', 'x'.repeat(VIEW_CAPS.postBytes))).rejects.toMatchObject({ code: 'invalid' })
    await expect(songstress.ui.views.post('scope', { n: 1n })).rejects.toMatchObject({ code: 'invalid' })
    // Nothing to say is said as null, as the app says it.
    expect(await songstress.ui.views.post('scope', undefined)).toBe(true)
    host.remove()
    expect(heard).toEqual([
      ['input', 'Prince'],
      ['change', 'Prince'],
      ['message', { title: 'So What' }],
      ['message', null],
    ])
  })

  it('draws a canvas when the frame asks, and stops after three throws in a row', async () => {
    const { drawCanvas } = await load()
    const seen: unknown[] = []
    const off = drawCanvas('scope', (context: { fill(width: number): void }, frame) => {
      seen.push(frame.width)
      context.fill(frame.width)
    })
    expect(view.canvases).toEqual(['scope'])
    const drawn: number[] = []
    expect(await view.draw('scope', { fill: (width: number) => drawn.push(width) })).toBe(true)
    expect(drawn).toEqual([320])
    const broken = { fill: () => { throw new Error('no paint') } }
    const errors = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    for (let at = 0; at < 3; at += 1) expect(await view.draw('scope', broken)).toBe(false)
    expect(await view.draw('scope', { fill: () => undefined })).toBe(false)
    errors.mockRestore()
    off.dispose()
    expect(view.canvases).toEqual([])
    expect(seen).toHaveLength(4)
  })

  // The frame stops the code past VIEW_CAPS.canvasMessagesPerSecond canvases named or let go of in a second (the
  // mock frame throws there): a view that names its canvas again on every resize is paced, the newest standing.
  it('names and lets go of its canvases within the frame’s count, the newest of each standing', async () => {
    const { drawCanvas } = await load()
    for (let n = 0; n < 30; n += 1) drawCanvas('scope', () => undefined).dispose()
    const drawn: string[] = []
    drawCanvas('scope', () => void drawn.push('kept'))
    await new Promise((resolve) => setTimeout(resolve, 1100))
    expect(view.canvases).toEqual(['scope'])
    expect(await view.draw('scope', {})).toBe(true)
    expect(drawn).toEqual(['kept'])
  })

  // What waits for the pace reaches the frame in an order it takes: a canvas let go before another is named, so the
  // frame, which draws no fifth, draws every canvas the code does.
  it('lets go of a canvas before it names another, whatever waited for the pace', async () => {
    const { drawCanvas } = await load()
    const drawings = new Map(['a', 'b', 'c', 'd'].map((id) => [id, drawCanvas(id, () => undefined)]))
    for (let n = 0; n < 12; n += 1) drawings.set('a', drawCanvas('a', () => undefined))
    drawings.get('a')?.dispose()
    drawCanvas('e', () => undefined)
    drawings.get('b')?.dispose()
    drawCanvas('a', () => undefined)
    await new Promise((resolve) => setTimeout(resolve, 1100))
    expect(view.canvases.toSorted()).toEqual(['a', 'c', 'd', 'e'])
  })

  // The frame draws four canvases and takes ids, contexts and motions of its own: refused where the code asks.
  it('refuses a canvas the frame would not draw where the code asks for it', async () => {
    const { drawCanvas } = await load()
    const codeOf = (run: () => unknown) => {
      try {
        run()
      } catch (error) {
        return (error as { code?: unknown }).code
      }
      return undefined
    }
    for (const id of ['a', 'b', 'c', 'd']) drawCanvas(id, () => undefined)
    expect(codeOf(() => drawCanvas('e', () => undefined))).toBe('limit-exceeded')
    expect(codeOf(() => drawCanvas('a', () => undefined))).toBeUndefined()
    expect(codeOf(() => drawCanvas('', () => undefined))).toBe('invalid')
    expect(codeOf(() => drawCanvas('x'.repeat(201), () => undefined))).toBe('invalid')
    expect(codeOf(() => drawCanvas('a', () => undefined, { context: 'webgpu' as never }))).toBe('invalid')
    expect(codeOf(() => drawCanvas('a', () => undefined, { motion: 'always' as never }))).toBe('invalid')
    expect(view.canvases).toEqual(['a', 'b', 'c', 'd'])
  })

  // The frame never asks for a frame past VIEW_CAPS.canvasSide or canvasPixels; were one asked, the canvas made
  // stays within them, drawn at the ratio that fits.
  it('draws a frame asked past the caps on a canvas within them', async () => {
    const { drawCanvas } = await load()
    const Made = (globalThis as unknown as { OffscreenCanvas: new (width: number, height: number) => object }).OffscreenCanvas
    const sizes: number[][] = []
    ;(globalThis as unknown as { OffscreenCanvas: unknown }).OffscreenCanvas = class extends Made {
      constructor(width: number, height: number) {
        super(width, height)
        sizes.push([width, height])
      }
    }
    const ratios: number[] = []
    drawCanvas('scope', (_context, frame) => void ratios.push(frame.pixelRatio))
    const scaled: number[] = []
    expect(await view.draw('scope', { setTransform: (ratio: number) => void scaled.push(ratio) }, { width: 5000, height: 4000, pixelRatio: 2 })).toBe(true)
    const [[width = 0, height = 0] = []] = sizes
    expect(width).toBeLessThanOrEqual(VIEW_CAPS.canvasSide)
    expect(width * height).toBeLessThanOrEqual(VIEW_CAPS.canvasPixels + 2 * VIEW_CAPS.canvasSide + 1)
    expect(width / height).toBeCloseTo(5000 / 4000, 2)
    expect(scaled).toEqual(ratios)
    expect(Math.round(5000 * (ratios[0] ?? 0))).toBe(width)
  })

  // The frame refuses a patch with a change over its caps and stops the code: refused where it is made, the
  // author is told why, and what else changes goes on.
  it('refuses a change the frame would refuse where the code makes it, and sends the rest', async () => {
    const { update } = await load()
    expect(() => update('count', { text: 'x'.repeat(VIEW_CAPS.patchChars) })).toThrow(`a text change is a text of at most ${VIEW_CAPS.textChars} characters`)
    expect(() => update('count', { text: '1', class: 'c'.repeat(VIEW_CAPS.classChars + 1) })).toThrow(`at most ${VIEW_CAPS.classChars} characters`)
    expect(() => update('', { hidden: true })).toThrow('an id is a text of 1 to 200 characters')
    update('name', { value: 'Prince' })
    await new Promise((resolve) => setTimeout(resolve, 40))
    expect(view.patches).toEqual([[['name', 'value', 'Prince']]])
  })

  it('tells every listener of a pointer when the canvas’s own onPointer throws', async () => {
    const { drawCanvas, on } = await load()
    drawCanvas('scope', () => undefined, {
      onPointer: () => {
        throw new Error('no aim')
      },
    })
    const heard: string[] = []
    on('pointer', (event) => heard.push(event.kind))
    const errors = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    await view.send({ type: 'pointer', id: 'scope', kind: 'down', x: 1, y: 2, buttons: 1, pointer: 'mouse' })
    expect(heard).toEqual(['down'])
    expect(errors).toHaveBeenCalledOnce()
    errors.mockRestore()
  })

  it('leaves a canvas drawn again alone when the first drawing’s handle is disposed', async () => {
    const { drawCanvas } = await load()
    const first = drawCanvas('scope', () => undefined)
    const drawn: string[] = []
    const second = drawCanvas('scope', () => void drawn.push('second'))
    first.dispose()
    expect(view.canvases).toEqual(['scope'])
    expect(await view.draw('scope', {})).toBe(true)
    expect(drawn).toEqual(['second'])
    second.dispose()
    expect(view.canvases).toEqual([])
  })

  // A test that clears its timers between views leaves a flush of the last one never run: the next view's changes
  // are sent all the same.
  it('sends the changes of a frame opened after a reset, though a flush the last one waited for never ran', async () => {
    vi.useFakeTimers()
    try {
      const { update } = await load()
      update('count', { text: '1' })
      await vi.advanceTimersByTimeAsync(0)
      update('count', { text: '2' })
      vi.clearAllTimers()
      view.close()
      view = openView({ html: HTML, view: 'scope' })
      update('count', { text: '3' })
      await vi.advanceTimersByTimeAsync(50)
      expect(view.patches).toEqual([[['count', 'text', '3']]])
    } finally {
      vi.useRealTimers()
    }
  })

  it('draws no frame of a size that is no finite number', async () => {
    const { drawCanvas } = await load()
    let drew = 0
    drawCanvas('scope', () => void (drew += 1))
    for (const frame of [{ width: Number.NaN }, { height: Number.POSITIVE_INFINITY }, { pixelRatio: Number.NaN }]) expect(await view.draw('scope', {}, frame)).toBe(false)
    expect(drew).toBe(0)
    expect(await view.draw('scope', {})).toBe(true)
  })

  it('starts afresh for a frame opened after it loaded, as a test’s module cache keeps a package', async () => {
    const { on, viewState } = await load()
    const heard: string[] = []
    on('click', (event) => heard.push(event.id))
    view.close()
    view = openView({ html: HTML, view: 'other' })
    expect(viewState().view).toBe('other')
    await view.click('add')
    expect(heard).toEqual([])
  })

  it('calls the few members a view has through the host', async () => {
    const host = createMockHost({ side: 'client', settings: { style: 'bars' } })
    const { songstress } = await load()
    expect(await songstress.settings.get('style')).toBe('bars')
    expect(Object.keys(songstress).sort()).toEqual(['commands', 'host', 'player', 'settings', 'ui'])
    host.remove()
  })
})
