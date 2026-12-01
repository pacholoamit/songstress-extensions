import { afterEach, describe, expect, it } from 'vitest'
import { createMockHost, type MockHost } from '../testing'

// The caps an app holds client code to, beside the player's (SPEC.md section 2, "Limits in an app"): the kit holds
// a test to them as the apps' sandbox does.

let host: MockHost | undefined
afterEach(() => {
  host?.remove()
  host = undefined
})

describe('the caps an app holds client code to', () => {
  it('reads the extension’s own files ten at once, then one a second, as the catalogue’s lists', async () => {
    host = createMockHost({ side: 'client' })
    const { songstress } = await import('../client')
    for (let at = 0; at < 10; at++) await songstress.storage.files.list()
    await expect(songstress.storage.files.read('pets/prince.png')).rejects.toMatchObject({ code: 'limit-exceeded' })
  })

  it('has two of those reads out at once at most: a third while two are out is refused, not queued', async () => {
    host = createMockHost({ side: 'client' })
    const { songstress } = await import('../client')
    const outcomes = await Promise.allSettled([songstress.storage.files.list(), songstress.library.listSongs(), songstress.storage.files.list()])
    expect(outcomes.map((outcome) => outcome.status)).toEqual(['fulfilled', 'fulfilled', 'rejected'])
    expect((outcomes[2] as PromiseRejectedResult).reason).toMatchObject({ code: 'limit-exceeded' })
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
