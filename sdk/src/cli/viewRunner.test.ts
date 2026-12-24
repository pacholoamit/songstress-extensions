import { runInNewContext } from 'node:vm'
import { describe, expect, it } from 'vitest'
import { VIEW_RUNNER } from './viewRunner.ts'

// The runner a built view carries, run against a document of the test's own:
// the view's code is started in a worker with a host that answers
// not-available, told where it is, and its patches are applied by id.

function page() {
  const elements: Record<string, Record<string, unknown>> = { count: { id: 'count', textContent: '0' }, name: { id: 'name', value: '' } }
  const sent: unknown[] = []
  const listeners: Record<string, ((event: unknown) => void)[]> = {}
  let blob = ''
  const worker = { postMessage: (message: unknown) => sent.push(message), onmessage: null as null | ((event: { data: unknown }) => void) }
  const media = { matches: true, addEventListener: () => undefined }
  const context = {
    document: {
      currentScript: { dataset: { view: 'scope' } },
      querySelector: () => ({ textContent: 'self.postMessage("hi")' }),
      getElementById: (id: string) => elements[id] ?? null,
      activeElement: null,
    },
    Worker: function Worker() {
      return worker
    },
    Blob: function Blob(parts: string[]) {
      blob = parts.join('')
    },
    URL: { createObjectURL: () => 'blob:view' },
    URLSearchParams,
    matchMedia: () => media,
    addEventListener: (type: string, listener: (event: unknown) => void) => (listeners[type] ??= []).push(listener),
    requestAnimationFrame: () => 0,
    performance: { now: () => 0 },
    location: { search: '?from=browser' },
    innerWidth: 390,
    innerHeight: 600,
    devicePixelRatio: 3,
    Object,
    Array,
    Math,
    String,
    Map,
  }
  runInNewContext(VIEW_RUNNER, context)
  return { elements, sent, listeners, worker, blob: () => blob }
}

describe('the runner of a view opened in a browser', () => {
  it('starts the code with a host that answers not-available, and tells it where it is', () => {
    const { sent, blob } = page()
    expect(blob()).toContain('not-available')
    expect(blob()).toContain('self.postMessage("hi")')
    expect(sent[0]).toEqual({ t: 'view', view: 'scope', params: { from: 'browser' }, size: { width: 390, height: 600 }, theme: { mode: 'dark', tokens: {} }, reducedMotion: true, canvas: false })
  })

  it('leaves its start for the code’s first statement, which runs before any message', () => {
    const { blob, sent } = page()
    const worker: Record<PropertyKey, unknown> = { self: { postMessage: () => undefined } }
    runInNewContext(blob(), worker)
    expect(runInNewContext('globalThis[Symbol.for("songstress.view.start")]', worker)).toEqual(sent[0])
  })

  it('applies a patch by id, and tells a click and typing', () => {
    const { elements, sent, listeners, worker } = page()
    worker.onmessage?.({ data: { t: 'patch', ops: [['count', 'text', '3'], ['name', 'value', 'Prince'], ['gone', 'text', 'x']] } })
    expect(elements.count?.textContent).toBe('3')
    expect(elements.name?.value).toBe('Prince')
    listeners.click?.[0]?.({ target: { closest: () => ({ id: 'count' }) }, clientX: 4, clientY: 5 })
    listeners.input?.[0]?.({ target: { id: 'name', value: 'Pach', type: 'text' } })
    expect(sent.slice(1)).toEqual([
      { t: 'event', event: { type: 'click', id: 'count', x: 4, y: 5 } },
      { t: 'event', event: { type: 'input', id: 'name', value: 'Pach' } },
    ])
  })
})
