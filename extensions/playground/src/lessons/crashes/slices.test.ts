import { songstress } from 'songstress/server'
import { createMockHost } from 'songstress/testing'
import { expect, it, vi } from 'vitest'
import manifest from '../../../songstress.json'
import { SONGS } from './songs'

// #region example
it('goes on from its place once the code starts again', async () => {
  const host = createMockHost({ manifest, side: 'server' })
  const start = () => {
    vi.resetModules()
    return import('./server')
  }
  const place = () =>
    songstress.storage.get('lesson/crashes', { userId: 'member' })

  await start()
  await host.run('crashes-work')
  expect(await place()).toMatchObject({ songs: 300 })

  // Stopped, then started again: its variables are gone, its place is not.
  await host.disable()
  await start()
  await host.run('crashes-work')
  await host.run('crashes-work')
  expect(await place()).toEqual({ songs: SONGS, seconds: 215_070 })
  host.remove()
})
// #endregion
