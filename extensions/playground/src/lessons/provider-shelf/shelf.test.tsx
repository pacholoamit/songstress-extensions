import { createMockHost, mount } from 'songstress/testing'
import { expect, it, vi } from 'vitest'
import manifest from '../../../songstress.json'
import { CARDS, Example } from './example'

it('opens only what its source finds by that id', async () => {
  // A mock app. A card that names a source the manifest's lookup does not
  // declare, or a kind it does not look up, throws as it is pressed.
  const app = createMockHost({ manifest, side: 'client' })
  const shelf = await mount(<Example />)
  for (const { id } of CARDS) await shelf.press(id)
  const opened = [...app.navigated]
  expect(opened).toHaveLength(CARDS.length)
  await shelf.unmount()
  app.remove()

  // A mock server: the source finds each thing by the id its card gave.
  const server = createMockHost({ manifest, side: 'server' })
  vi.resetModules()
  await import('../../server')
  for (const to of opened) {
    if (!('catalog' in to)) throw new Error('This card opens another page')
    const lookup = server.provider('lookup', to.source)
    const found = await lookup[to.catalog]?.(to.id, { userId: 'ana' })
    expect(found).toMatchObject({ id: to.id })
  }
  server.remove()
})
