import { createMockHost } from 'songstress/testing'
import { readOverlay, UI_CAPS } from 'songstress/ui'
import { expect, it, vi } from 'vitest'
import manifest from '../../../songstress.json'

it('draws the practice overlay at its size, and its Done runs', async () => {
  const host = createMockHost({ manifest, side: 'server' })
  vi.resetModules()
  await import('./server')

  // Mounted as an app mounts it: told its declared size, drawn as an app
  // draws it, and pressed as a person presses.
  const overlay = await host.mount('overlay', 'practice')
  expect(overlay.drawn).toEqual({ children: [
    { type: 'text', style: 'heading', text: '280 by 140' },
    { type: 'text', tone: 'muted', text: 'Nothing told of the player' },
    { type: 'button', title: 'Done',
      action: { type: 'invoke', command: 'overlays-done' } },
  ] })
  expect(await overlay.press('Done')).toEqual(
    { type: 'invoke', command: 'overlays-done' })
  expect(await host.run('overlays-done', undefined, { source: 'menu' }))
    .toEqual({ action: { type: 'toast', message: 'Practice done' } })

  // readOverlay is the reading behind it: past UI_CAPS.overlayNodes, 200,
  // an app draws nothing.
  const text = { type: 'text', text: 'One more' }
  const children = Array.from({ length: UI_CAPS.overlayNodes + 1 }, () => text)
  expect(readOverlay({ children })).toEqual(
    { ok: false, reason: 'too-large' })
  host.remove()
})
