import { createMockHost } from 'songstress/testing'
import { expect, it } from 'vitest'
import manifest from './sync.json'

// #region example
it('runs for a member once their account is filled in', async () => {
  const host = createMockHost({ manifest, side: 'server' })
  await import('./sync')

  // Songstress runs nothing, and the mock says which setting is empty.
  await expect(host.run('sync')).rejects.toThrow('"account" is empty')

  // Ana fills in theirs. Another member’s is still empty.
  await host.setSetting('account', 'ana', { userId: 'member' })
  expect(await host.run('sync')).toEqual({ value: 'Synced as ana' })
  await expect(host.run('sync', undefined, { userId: 'reyna' }))
    .rejects.toThrow('"account" is empty')
  host.remove()
})
// #endregion
