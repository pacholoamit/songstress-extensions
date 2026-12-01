import { describe, expect, it } from 'vitest'
import { createMockHost } from '../testing'

// host.player is MockPlayerState, and nothing of the mock's own beside it.
describe('host.player', () => {
  it('is what MockPlayerState names, and nothing else', () => {
    const host = createMockHost({ side: 'client', player: { queue: [{ id: 's1', title: 'So What', artist: 'Miles Davis' }], playing: true } })
    try {
      expect(host.player).toStrictEqual({ queue: ['s1'], song: 's1', positionS: 0, playing: true, volume: 1, shuffle: false, repeat: 'off' })
    } finally {
      host.remove()
    }
  })

  // Only a command a person ran is a press: one that code ran is none of its own.
  it('takes a command code ran for no press', async () => {
    const queue = [{ id: 's1', title: 'So What', artist: 'Miles Davis' }]
    const host = createMockHost({ side: 'client', player: { queue, playing: true, library: [{ id: 's2', title: 'Blue in Green', artist: 'Miles Davis' }] } })
    try {
      const { songstress } = await import('../client')
      songstress.commands.register('mix', async () => void (await songstress.player.playSongs(['s2'])))
      await expect(host.run('mix', undefined, { source: 'code' })).rejects.toMatchObject({ code: 'not-available' })
      await host.run('mix')
      expect(host.player.song).toBe('s2')
    } finally {
      host.remove()
    }
  })
})
