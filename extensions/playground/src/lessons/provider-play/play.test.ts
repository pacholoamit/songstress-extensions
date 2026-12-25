import { createMockHost } from 'songstress/testing'
import { expect, it, vi } from 'vitest'
import manifest from '../../../songstress.json'
import { SOURCE } from '../providers/catalogue'

// #region example
it('says where a track plays from, while the admin has play on', async () => {
  const host = createMockHost({ manifest, side: 'server' })
  vi.resetModules()
  const { play } = await import('./server')
  const track = { id: 'c-major', title: 'C Major Scale', artists: [] }

  // The provider itself, called in place.
  expect(await play.resolve(track, {})).toMatchObject({ container: 'ogg' })

  // As Songstress asks it: registered, this practice one answers nothing.
  const source = host.provider('play', SOURCE)
  expect(await source.resolve(track, {})).toBeNull()
  // The admin turns its play off: Songstress asks it no more.
  host.setPlay(SOURCE, false)
  await expect(source.resolve(track, {})).rejects.toThrow('switched off')
  host.remove()
})
// #endregion
