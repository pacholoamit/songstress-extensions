import { afterEach, describe, expect, it, vi } from 'vitest'
import { LIMITS } from '../limits'
import { createMockHost, type MockHost } from '../testing'

// The caps an app holds client code to, beside the player's (SPEC.md section 2, "Limits in an app"): the kit holds
// a test to them as the apps' sandbox does.

let host: MockHost | undefined
afterEach(() => {
  host?.remove()
  host = undefined
  vi.useRealTimers()
})

describe('the caps an app holds client code to', () => {
  it('reads the extension’s own files twenty at once, then four a second, as the catalogue’s lists: the next waits its quarter of one', async () => {
    vi.useFakeTimers()
    host = createMockHost({ side: 'client' })
    const { songstress } = await import('../client')
    for (let at = 0; at < 20; at++) await songstress.storage.files.list()
    let read = false
    const next = songstress.storage.files.list().then(() => (read = true))
    await vi.advanceTimersByTimeAsync(249)
    expect(read).toBe(false)
    await vi.advanceTimersByTimeAsync(1)
    await next
    expect(read).toBe(true)
  })

  it('has two of those reads out at once at most: one past them waits its turn, and every one is answered', async () => {
    const out = { now: 0, most: 0 }
    const listSongs = async () => {
      out.most = Math.max(out.most, ++out.now)
      await new Promise<void>((resolve) => setImmediate(resolve))
      out.now -= 1
      return { items: [], nextCursor: null }
    }
    host = createMockHost({ side: 'client', answers: { 'library.listSongs': listSongs } })
    const { songstress } = await import('../client')
    const outcomes = await Promise.allSettled(Array.from({ length: 4 }, () => songstress.library.listSongs()))
    expect(outcomes.map((outcome) => outcome.status)).toEqual(['fulfilled', 'fulfilled', 'fulfilled', 'fulfilled'])
    expect(out.most).toBe(2)
  })

  it('lets a list go that finds no turn and no answer in twenty seconds from when it was asked, saying so', async () => {
    vi.useFakeTimers()
    host = createMockHost({ side: 'client', answers: { 'library.listSongs': () => new Promise(() => undefined) } })
    const { songstress } = await import('../client')
    const asked = Promise.allSettled(Array.from({ length: 3 }, () => songstress.library.listSongs()))
    await vi.advanceTimersByTimeAsync(20_000)
    const [first, , third] = await asked
    expect(first).toMatchObject({ status: 'rejected', reason: { code: 'limit-exceeded', message: 'library.listSongs: no answer in 20 seconds' } })
    expect(third).toMatchObject({ status: 'rejected', reason: { code: 'limit-exceeded' } })
  })

  it('takes a server entry’s registers up to the server’s number, and one more once a listener is let go', async () => {
    host = createMockHost({ side: 'server' })
    const { songstress } = await import('../server')
    const listens = () => songstress.hooks.onEnable(() => undefined)
    for (let at = 1; at < LIMITS.registrations; at++) listens()
    const last = listens()
    expect(listens).toThrow(expect.objectContaining({ code: 'limit-exceeded' }))
    last.dispose()
    expect(listens).not.toThrow()
  })

  it('takes 64 listeners of a hook, and stops the code at the next', async () => {
    host = createMockHost({ side: 'client' })
    const { songstress } = await import('../client')
    for (let at = 0; at < 64; at++) songstress.hooks.onTrackChange(() => undefined)
    expect(() => songstress.hooks.onTrackChange(() => undefined)).toThrow('64 listeners')
  })

  it('has 1,024 calls wait at once, and stops the code at the next', async () => {
    host = createMockHost({ side: 'client', answers: { 'settings.get': () => new Promise(() => undefined) } })
    const { songstress } = await import('../client')
    for (let at = 0; at < 1024; at++) void songstress.settings.get('style')
    await expect(songstress.settings.get('style')).rejects.toThrow('1,024 calls')
  })
})
