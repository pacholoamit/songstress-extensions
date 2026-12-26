import { afterEach, describe, expect, it } from 'vitest'
import type { PlayerState, QueueState, Song } from '../api/index'
import { songstress as client } from '../client'
import { createMockHost, type MockHost, type MockHostOptions, type MockPlayer } from '../testing'

// Code's own asks of the player tell the hooks an app tells after them
// (packages/app's sandbox/followPlayer.ts, which hears the player's store
// whoever changed it), in the app's order, through the one function the
// mock's every change goes through (player.ts's toldSince): a test that asks
// hears what an app's code would, none emitted by hand.

const song = (id: string): Song => ({ id, title: id.toUpperCase(), artist: 'Bill Evans' })
const HOOKS = ['onTrackChange', 'onPlay', 'onPause', 'onSeek', 'onProgress', 'onVolumeChange', 'onQueueChange', 'onShuffleChange', 'onRepeatChange'] as const
const PERMISSIONS = { 'listening.read': { reason: 'Follow what plays.' }, 'player.control': { reason: 'Play what you pick.' } }

let host: MockHost | undefined
afterEach(() => {
  host?.remove()
  host = undefined
})

/** Each hook's telling, put shortly: a song by its id, the queue by its ids and place. */
function short(hook: string, args: unknown[]): unknown[] {
  const [first] = args
  if (hook === 'onQueueChange') return [hook, (first as QueueState).songs.map((one) => one.id), (first as QueueState).index]
  if (hook === 'onTrackChange' || hook === 'onPlay' || hook === 'onPause') return [hook, (first as Song | null)?.id ?? null, (args[1] as PlayerState).playing]
  return [hook, first]
}

/** A client mock with `player`, whose code listens to every player hook: what it heard, in order. */
function listening(player: MockPlayer, more: MockHostOptions = {}): unknown[][] {
  host = createMockHost({ side: 'client', manifest: { permissions: PERMISSIONS, hooks: { client: [...HOOKS] } }, player, ...more })
  const heard: unknown[][] = []
  for (const hook of HOOKS) (client.hooks[hook] as (listener: (...args: unknown[]) => void) => unknown)((...args) => void heard.push(short(hook, args)))
  return heard
}

const QUEUE = [song('s1'), song('s2'), song('s3')]

describe("code's own asks of the player tell the hooks an app tells", () => {
  it('queue.add: onQueueChange; onto an empty queue, onTrackChange first, as the app’s first song becomes current', async () => {
    const heard = listening({ queue: [song('s1')], playing: true, library: [song('s2'), song('s3')] })
    await client.queue.add(['s2'])
    expect(heard).toEqual([['onQueueChange', ['s1', 's2'], 0]])
    await client.queue.add(['s3'], { next: true })
    expect(heard.slice(1)).toEqual([['onQueueChange', ['s1', 's3', 's2'], 0]])
    host?.remove()
    const fresh = listening({ library: [song('s2')] })
    await client.queue.add(['s2'])
    expect(fresh).toEqual([
      ['onTrackChange', 's2', false],
      ['onQueueChange', ['s2'], 0],
    ])
  })

  it('playSongs: onTrackChange, onPlay, onQueueChange, in that order', async () => {
    const heard = listening({ library: QUEUE })
    await client.player.playSongs(['s1', 's2'], { startIndex: 1 })
    expect(heard).toEqual([
      ['onTrackChange', 's2', true],
      ['onPlay', 's2', true],
      ['onQueueChange', ['s1', 's2'], 1],
    ])
  })

  it('next: the song after it plays, told; from the last song, the first, as the app’s Next', async () => {
    const heard = listening({ queue: QUEUE, index: 1 })
    await client.player.next()
    expect(heard).toEqual([
      ['onTrackChange', 's3', true],
      ['onPlay', 's3', true],
    ])
    await client.player.next()
    expect(heard.slice(2)).toEqual([
      ['onTrackChange', 's1', true],
      ['onPlay', 's1', true],
    ])
    expect(host?.player).toMatchObject({ song: 's1', positionS: 0, playing: true })
  })

  it('previous: past a song’s first seconds it starts again, paused as it was (onSeek alone); before them, the song before, from the first the last', async () => {
    const heard = listening({ queue: QUEUE, index: 1, positionS: 42.5 })
    await client.player.previous()
    expect(heard).toEqual([['onSeek', 0]])
    expect(host?.player).toMatchObject({ song: 's2', positionS: 0, playing: false })
    await client.player.previous()
    await client.player.previous()
    expect(heard.slice(1)).toEqual([
      ['onTrackChange', 's1', true],
      ['onPlay', 's1', true],
      ['onTrackChange', 's3', true],
      ['onPlay', 's3', true],
    ])
  })

  it('pause and play: onPause, then onPlay, with the song and the state after', async () => {
    const heard = listening({ queue: QUEUE, playing: true })
    await client.player.pause()
    await client.player.play()
    expect(heard).toEqual([
      ['onPause', 's1', false],
      ['onPlay', 's1', true],
    ])
  })

  it('seek: onSeek, for a move back, or on by more than the apps’ two seconds; a smaller move while it plays, onProgress', async () => {
    const heard = listening({ queue: QUEUE, positionS: 42.5, playing: true })
    await client.player.seek(10)
    await client.player.seek(11)
    await client.player.seek(60)
    expect(heard).toEqual([
      ['onSeek', 10],
      ['onProgress', 11],
      ['onSeek', 60],
    ])
  })

  it('onProgress at most once a second, and none while the song is paused', async () => {
    const heard = listening({ queue: QUEUE, positionS: 10, playing: true })
    await client.player.seek(11)
    await client.player.seek(12)
    await client.player.pause()
    await client.player.seek(12.5)
    expect(heard).toEqual([
      ['onProgress', 11],
      ['onPause', 's1', false],
    ])
  })

  it('setVolume, setShuffle and setRepeat: each its own hook, and none when nothing changed', async () => {
    const heard = listening({ queue: QUEUE, volume: 0.8 })
    await client.player.setVolume(0.5)
    await client.player.setShuffle(true)
    await client.player.setRepeat('all')
    await client.player.setRepeat('all')
    expect(heard).toEqual([
      ['onVolumeChange', 0.5],
      ['onShuffleChange', true],
      ['onRepeatChange', 'all'],
    ])
  })

  it('queue.remove, move and clear, right after a press: onQueueChange each', async () => {
    const heard = listening({ queue: [...QUEUE, song('s4')], playing: true })
    host?.press()
    await client.queue.remove(1, 's2')
    await client.queue.move(2, 1, 's4')
    await client.queue.clear()
    expect(heard).toEqual([
      ['onQueueChange', ['s1', 's3', 's4'], 0],
      ['onQueueChange', ['s1', 's4', 's3'], 0],
      ['onQueueChange', ['s1'], 0],
    ])
  })

  it('tells no hook the manifest does not list, nor any while the member listens privately; the player changes all the same', async () => {
    const heard = listening({ library: QUEUE }, { manifest: { permissions: PERMISSIONS, hooks: { client: ['onQueueChange'] } } })
    await client.player.playSongs(['s1'])
    expect(heard).toEqual([['onQueueChange', ['s1'], 0]])
    host?.remove()
    const hushed = listening({ library: QUEUE }, { library: { privately: ['member'] } })
    await client.player.playSongs(['s1'])
    expect(hushed).toEqual([])
    expect(host?.player.song).toBe('s1')
  })
})

describe('what plays, read while the member listens privately', () => {
  it('is told to no code: player.getState and queue.get answer not-available, as the apps answer them', async () => {
    listening({ queue: QUEUE, playing: true }, { library: { privately: ['member'] } })
    const told = { code: 'not-available', message: 'the member is listening privately: what plays is not told' }
    await expect(client.player.getState()).rejects.toMatchObject(told)
    await expect(client.queue.get()).rejects.toMatchObject(told)
  })

  it('is counted all the same: a code that reads on at once meets the limit', async () => {
    listening({ queue: QUEUE }, { library: { privately: ['member'] } })
    const outcomes = await Promise.allSettled(Array.from({ length: 80 }, () => client.player.getState()))
    const codes = new Set(outcomes.map((outcome) => (outcome.status === 'rejected' ? (outcome.reason as { code: string }).code : 'answered')))
    expect([...codes].toSorted()).toEqual(['limit-exceeded', 'not-available'])
  })

  it('is read as ever by a member who does not', async () => {
    listening({ queue: QUEUE, playing: true }, { library: { privately: ['someone else'] } })
    expect(await client.player.getState()).toMatchObject({ song: { id: 's1' }, playing: true })
    expect((await client.queue.get()).songs).toHaveLength(3)
  })
})
