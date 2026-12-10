import { SongstressError } from 'songstress'
import { createMockHost, type MockHost } from 'songstress/testing'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import manifest from '../songstress.json'
import { player, row, song, spriteIn } from './testing'

// The overlay is mounted as the web app mounts it, and told what the client
// hooks tell; each test reads which row of the sheet the pet plays.

let host: MockHost
const one = song('s1')
const two = song('s2')

async function start(answers?: Record<string, (...args: never[]) => unknown>, plays = false) {
  host = createMockHost({ manifest, side: 'client', player: { queue: [one, two], index: 0, playing: plays }, answers })
  vi.resetModules()
  await import('./overlay')
}

/** Moves the clock past whatever plays once. */
function later() {
  vi.setSystemTime(Date.now() + 5000)
}

/** The pet shows: it reads what plays, waves hello, and is done waving. */
async function appears() {
  const pet = await host.mount('overlay', 'pet')
  await vi.waitFor(() => expect(spriteIn(pet.tree)?.row).toBe(row('waving')))
  later()
  return pet
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
})

afterEach(() => {
  host.remove()
  vi.useRealTimers()
})

it('waves hello as it appears, then idles while nothing plays', async () => {
  await start()
  const pet = await host.mount('overlay', 'pet')
  await vi.waitFor(() => expect(spriteIn(pet.tree)?.row).toBe(row('waving')))
  const sprite = spriteIn(pet.tree)
  expect(sprite?.loop).toBe(false)
  expect(sprite?.then).toMatchObject({ row: row('idle'), loop: true })
  expect(sprite?.source).toEqual({ asset: 'assets/prince/spritesheet.webp' })
  expect(sprite?.durations).toEqual([140, 140, 140, 280])
})

it('runs while a song plays, and idles at a pause', async () => {
  await start()
  const pet = await appears()
  await host.emit('onPlay', one, player(one))
  await vi.waitFor(() => expect(spriteIn(pet.tree)).toMatchObject({ row: row('running'), loop: true, frames: 6 }))
  await host.emit('onPause', one, player(one, false))
  await vi.waitFor(() => expect(spriteIn(pet.tree)).toMatchObject({ row: row('idle'), loop: true }))
})

it('waves once at a new song, then goes on running', async () => {
  await start()
  const pet = await host.mount('overlay', 'pet')
  later()
  await host.emit('onTrackChange', two, player(two))
  await host.emit('onPlay', two, player(two))
  await vi.waitFor(() => expect(spriteIn(pet.tree)).toMatchObject({ row: row('waving'), loop: false, then: { row: row('running') } }))
  // Over, the wave is not played again when the loop changes.
  later()
  await host.emit('onPlaybackState', 'waiting', two)
  await vi.waitFor(() => expect(spriteIn(pet.tree)).toMatchObject({ row: row('waiting'), loop: true }))
})

it('jumps when the member likes the song playing, not another', async () => {
  await start()
  const pet = await appears()
  await host.emit('onPlay', one, player(one))
  await host.emit('onFavorite', { type: 'song', song: two }, { userId: 'member', favorite: true, at: '2026-12-01T10:00:00Z' })
  await host.emit('onFavorite', { type: 'song', song: one }, { userId: 'member', favorite: false, at: '2026-12-01T10:00:01Z' })
  await vi.waitFor(() => expect(spriteIn(pet.tree)?.row).toBe(row('running')))
  await host.emit('onFavorite', { type: 'song', song: one }, { userId: 'member', favorite: true, at: '2026-12-01T10:00:02Z' })
  await vi.waitFor(() => expect(spriteIn(pet.tree)).toMatchObject({ row: row('jumping'), loop: false, then: { row: row('running') } }))
})

it('waits while a song loads, and runs once it sounds', async () => {
  await start()
  const pet = await appears()
  await host.emit('onPlay', one, player(one))
  await host.emit('onPlaybackState', 'waiting', one)
  await vi.waitFor(() => expect(spriteIn(pet.tree)?.row).toBe(row('waiting')))
  await host.emit('onProgress', 1, player(one))
  await vi.waitFor(() => expect(spriteIn(pet.tree)?.row).toBe(row('running')))
})

it('fails once when a song cannot play, then idles', async () => {
  await start()
  const pet = await host.mount('overlay', 'pet')
  await host.emit('onPlay', one, player(one))
  later()
  await host.emit('onPlaybackState', 'failed', one)
  await vi.waitFor(() => expect(spriteIn(pet.tree)).toMatchObject({ row: row('failed'), loop: false, then: { row: row('idle') } }))
})

it('idles, and never waves, for a member who listens privately', async () => {
  await start({
    'player.getState': () => {
      throw new SongstressError('not-available', 'Private listening is on.')
    },
  })
  const pet = await host.mount('overlay', 'pet')
  await vi.waitFor(() => expect(spriteIn(pet.tree)).toMatchObject({ row: row('idle'), loop: true }))
})

it('follows the pet, the size and the showing the member chooses on any app, as the store changes', async () => {
  await start()
  const pet = await host.mount('overlay', 'pet')
  await vi.waitFor(() => expect(spriteIn(pet.tree)?.source).toEqual({ asset: 'assets/prince/spritesheet.webp' }))
  // The Pets page's command keeps the choice in the member's store: the overlay follows it, no message needed.
  await host.setStored('prefs', { pet: 'reyna', size: 'large', shown: true })
  expect(spriteIn(pet.tree)?.source).toEqual({ asset: 'assets/reyna/spritesheet.webp' })
  // Large: the sprite fills the box, alone.
  const large = pet.tree as { tree: { children: { type: string; width?: string }[] } }
  expect(large.tree.children).toMatchObject([{ type: 'sprite', width: 'fill' }])

  await host.setStored('prefs', { pet: 'reyna', size: 'medium', shown: true })
  expect(pet.tree).toMatchObject({ tree: { children: [{ type: 'stack', padding: 'large' }] } })

  await host.setStored('prefs', { pet: 'reyna', size: 'small', shown: true })
  expect(pet.tree).toMatchObject({
    tree: { children: [{ type: 'stack', direction: 'horizontal', gap: 'none', children: [{ type: 'spacer', grow: true }, { type: 'sprite', grow: true }] }] },
  })

  await host.setStored('prefs', { pet: 'reyna', size: 'small', shown: false })
  expect(spriteIn(pet.tree)).toBeNull()
})

it('catches up with a choice its app never heard when the app reconnects', async () => {
  await start()
  const pet = await host.mount('overlay', 'pet')
  await vi.waitFor(() => expect(spriteIn(pet.tree)?.source).toEqual({ asset: 'assets/prince/spritesheet.webp' }))
  await host.setStored('prefs', { pet: 'reyna', size: 'medium', shown: true }, { missed: true })
  await host.reconnect()
  expect(spriteIn(pet.tree)?.source).toEqual({ asset: 'assets/reyna/spritesheet.webp' })
})

it('reads the choice from the store when it starts, a pet of the member’s own among them', async () => {
  const stored: Record<string, unknown> = {
    prefs: { pet: 'pet-luna', size: 'large', shown: true },
    pets: [{ id: 'pet-luna', name: 'Luna', file: 'pets/pet-luna/spritesheet.webp' }],
  }
  await start({ 'storage.get': ((key: string) => stored[key] ?? null) as never })
  const pet = await host.mount('overlay', 'pet')
  await vi.waitFor(() => expect(spriteIn(pet.tree)?.source).toEqual({ file: 'pets/pet-luna/spritesheet.webp' }))
})

it('started again in the middle of a song, runs at once and jumps at a like', async () => {
  // The app may start the code again at any time (a permission given again,
  // code that stopped answering); the first it hears may be a hook, before
  // the pet shows. What plays is read when the pet appears.
  await start(undefined, true)
  try {
    await host.emit('onProgress', 12, player(one))
  } catch {
    // Nothing listens before the pet shows: the hook is heard by no one.
  }
  const pet = await host.mount('overlay', 'pet')
  await vi.waitFor(() => expect(spriteIn(pet.tree)).toMatchObject({ row: row('waving'), then: { row: row('running') } }))
  later()
  await host.emit('onFavorite', { type: 'song', song: one }, { userId: 'member', favorite: true, at: '2026-12-01T10:00:00Z' })
  await vi.waitFor(() => expect(spriteIn(pet.tree)).toMatchObject({ row: row('jumping'), loop: false, then: { row: row('running') } }))
})

it('asks the app to draw nothing anew: the app draws it each time it shows', async () => {
  await start()
  await host.mount('overlay', 'pet')
  expect(host.calls.filter((call) => call.member === 'ui.refresh')).toEqual([])
})
