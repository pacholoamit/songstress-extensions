import { describe, expect, it } from 'vitest'
import { createMockHost } from '../testing'

// The mock host's playlists take song ids as the server does: 1 to 200 of them, in a list, to add and to take
// away alike.
describe('the mock host’s playlists', () => {
  const library = {
    songs: [{ id: 's1', title: 'Blue in Green', artist: 'Miles Davis' }],
    playlists: [{ id: 'p1', name: 'Mine', ownerId: 'ana', songIds: ['s1'] }],
    yes: { ana: ['library.write' as const] },
  }

  it('takes away 1 to 200 song ids, in a list, and refuses anything else as invalid', async () => {
    const host = createMockHost({ library })
    try {
      const { songstress } = await import('../server')
      for (const ids of ['s1', [], Array.from({ length: 201 }, () => 's1'), undefined]) {
        await expect(songstress.library.removeFromPlaylist('p1', ids as never, { userId: 'ana' }), JSON.stringify(ids)).rejects.toMatchObject({ code: 'invalid' })
      }
      expect(await songstress.library.removeFromPlaylist('p1', ['s1', 'nope'], { userId: 'ana' })).toMatchObject({ songs: 1 })
    } finally {
      host.remove()
    }
  })
})
