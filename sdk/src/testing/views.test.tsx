import { afterEach, describe, expect, it, vi } from 'vitest'
import { Button } from '../ui'
import { createMockHost, mount, openView, type MockHost, type OpenedView } from '../testing'

// An in-app view held as the app's frame holds one (views.ts): what client code posts, and what a person does in
// it, has reached its elements when the call resolves, by the runtime's word that nothing of the code's changes
// waits to be sent, never by a clock of the test's.

const HTML = '<p id="said"></p><p id="count">0</p><button id="add">Add</button>'

let view: OpenedView | undefined
let host: MockHost | undefined
afterEach(() => {
  view?.close()
  view = undefined
  host?.remove()
  host = undefined
  vi.useRealTimers()
})

/** The view's code: a click counts, a message is said. */
async function opened() {
  view = openView({ html: HTML, view: 'scope' })
  vi.resetModules()
  const { on, update } = await import('../view')
  let count = 0
  on('click', () => update('count', { text: String((count += 1)) }))
  on('message', (event) => update('said', { text: JSON.stringify(event.data) }))
  return { view, update }
}

/** A patch sent just now: the view's next waits for the frame's pace (a hundred a second), as in the app. */
async function justSent(update: (id: string, change: { text: string }) => void) {
  update('count', { text: 'sent' })
  for (let turn = 0; turn < 5; turn += 1) await Promise.resolve()
}

describe('an in-app view in a test', () => {
  it('has applied what client code posts once ui.views.post resolves, though the frame’s pace held its patch back', async () => {
    const { view, update } = await opened()
    host = createMockHost({ side: 'client' })
    const { songstress } = await import('../client')
    await justSent(update)
    expect(await songstress.ui.views.post('scope', { title: 'So What' })).toBe(true)
    expect(view.element('said').text).toBe('{"title":"So What"}')
    expect(await songstress.ui.views.post('other', {})).toBe(false)
  })

  it('views closed in any order leave the open one its canvas, and the test its own once none is open', () => {
    const slot = globalThis as { OffscreenCanvas?: unknown }
    const had = slot.OffscreenCanvas
    const first = openView({ html: HTML, view: 'one' })
    const second = openView({ html: HTML, view: 'two' })
    const drawing = slot.OffscreenCanvas
    first.close()
    expect(slot.OffscreenCanvas).toBe(drawing)
    second.close()
    expect(slot.OffscreenCanvas).toBe(had)
  })

  it('a view of the same id closed before leaves the open one its posts', async () => {
    const stale = openView({ html: HTML, view: 'scope' })
    const { view } = await opened()
    stale.close()
    host = createMockHost({ side: 'client' })
    const { songstress } = await import('../client')
    expect(await songstress.ui.views.post('scope', { title: 'Still here' })).toBe(true)
    expect(view.element('said').text).toBe('{"title":"Still here"}')
  })

  it('has applied a post a pressed control made once the press resolves', async () => {
    const { view, update } = await opened()
    host = createMockHost({ side: 'client' })
    const { songstress } = await import('../client')
    const page = await mount(<Button title="Tell the view" onPress={async () => void (await songstress.ui.views.post('scope', { posts: 1 }))} />)
    await justSent(update)
    await page.press('Tell the view')
    expect(view.element('said').text).toBe('{"posts":1}')
    await page.unmount()
  })

  it('waits on no clock of its own: a click settles with the test’s timers held', async () => {
    vi.useFakeTimers()
    const { view } = await opened()
    let settled = false
    void view.click('add').then(() => {
      settled = true
    })
    for (let turn = 0; turn < 100 && !settled; turn += 1) await Promise.resolve()
    expect(settled).toBe(true)
    expect(view.element('count').text).toBe('1')
  })
})

describe('an in-app view’s changes', () => {
  it('tells each patch applied: a change its code makes later is waited for on that word, with no timer in the test', async () => {
    view = openView({ html: HTML, view: 'scope' })
    vi.resetModules()
    const { on, update } = await import('../view')
    let land = () => undefined as void
    const landing = new Promise<void>((resolve) => (land = resolve))
    on('click', () => void landing.then(() => update('count', { text: 'landed' })))
    await view.click('add')
    expect(view.element('count').text).toBeUndefined()
    const opened = view
    const shown = new Promise<void>((resolve) => {
      const listening = opened.subscribe(() => {
        if (opened.element('count').text !== 'landed') return
        listening.dispose()
        resolve()
      })
    })
    land()
    await shown
    expect(view.element('count').text).toBe('landed')
  })

  it('waits until what it shows holds, on that word; a view closed first refuses the wait', async () => {
    view = openView({ html: HTML, view: 'scope' })
    vi.resetModules()
    const { on, update } = await import('../view')
    let land = () => undefined as void
    const landing = new Promise<void>((resolve) => (land = resolve))
    on('click', () => void landing.then(() => update('count', { text: 'landed' })))
    await view.click('add')
    const shown = view.until((opened) => opened.element('count').text === 'landed')
    land()
    await shown
    expect(view.element('count').text).toBe('landed')
    const never = view.until((opened) => opened.element('count').text === 'never')
    view.close()
    await expect(never).rejects.toThrow('the view was closed before what it waited for showed')
  })
})

