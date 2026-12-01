import { afterEach, describe, expect, it, vi } from 'vitest'
import type { PlayerState, Song } from '../../api/index'
import { createMockHost, mount, type MockHost } from '../../testing'
import { Button, Stack, Text, usePlayer, useSetting, useState, useStored } from '../../ui'

// Conformance cases 54 to 56 (design section 9): the hooks that need a
// host, on the mock host.

let host: MockHost | undefined
afterEach(() => {
  host?.remove()
  host = undefined
})

const SONG: Song = { id: 's1', title: 'So What', artist: 'Miles Davis' }
const STATE = { song: SONG, playing: true, positionS: 10, durationS: 562, volume: 0.8 } as PlayerState
const said = (tree: unknown) => JSON.stringify(tree)

function Player() {
  const player = usePlayer()
  return <Text>{player ? `${player.song?.title ?? 'nothing'} ${player.playing ? 'playing' : 'paused'} at ${player.positionS}, volume ${player.volume}` : 'unknown'}</Text>
}

describe('the hooks that need a host', () => {
  it('54. usePlayer: getState first, then each hook’s state; its listeners go at the unmount', async () => {
    const hooks = ['onPlay', 'onPause', 'onTrackChange', 'onSeek', 'onProgress', 'onVolumeChange']
    host = createMockHost({ side: 'client', manifest: { permissions: { 'listening.read': {} }, hooks: { client: hooks } }, answers: { 'player.getState': () => STATE } })
    const page = await mount(<Player />)
    await vi.waitFor(() => expect(said(page.tree)).toContain('So What playing at 10, volume 0.8'))
    await host.emit('onPause', SONG, { ...STATE, playing: false, positionS: 12 })
    await vi.waitFor(() => expect(said(page.tree)).toContain('So What paused at 12'))
    await host.emit('onSeek', 100, { ...STATE, playing: false, positionS: 100 })
    await host.emit('onVolumeChange', 0.3)
    await vi.waitFor(() => expect(said(page.tree)).toContain('paused at 100, volume 0.3'))
    await page.unmount()
    await expect(host.emit('onPlay', SONG, STATE)).rejects.toThrow(/Nothing listens to onPlay/)
  })

  it('54. usePlayer: undefined without the listening.read permission', async () => {
    host = createMockHost({ side: 'client', manifest: { permissions: {} }, answers: { 'player.getState': () => STATE } })
    const page = await mount(<Player />)
    await page.rerender()
    expect(said(page.tree)).toContain('unknown')
    await page.unmount()
  })

  it('55. useSetting: the value, then a change to that key; a change to another is not its', async () => {
    host = createMockHost({ side: 'client', settings: { name: 'Reyna' } })
    function Greeting() {
      return <Text>{`Hello, ${useSetting<string>('name') ?? 'you'}`}</Text>
    }
    const page = await mount(<Greeting />)
    await vi.waitFor(() => expect(said(page.tree)).toContain('Hello, Reyna'))
    const changed = host.registered<(change: { key: string; value?: string }) => void>('settings.onChange')
    changed({ key: 'other', value: 'Prince' })
    changed({ key: 'name', value: 'Edward' })
    await vi.waitFor(() => expect(said(page.tree)).toContain('Hello, Edward'))
    await page.unmount()
  })

  it('56. useStored: the initial value while it loads, then the stored one; set shows at once and is written', async () => {
    let answer: (value: unknown) => void = () => undefined
    host = createMockHost({
      side: 'client',
      manifest: { permissions: { storage: {} } },
      answers: {
        'storage.get': () => new Promise((resolve) => (answer = resolve)),
        'storage.set': () => undefined,
      },
    })
    function Count() {
      const [count, setCount, loading] = useStored('count', 0)
      return (
        <Stack>
          <Text>{loading ? `loading ${count}` : `count ${count}`}</Text>
          <Button title="Add" onPress={() => setCount((was) => was + 1)} />
        </Stack>
      )
    }
    const page = await mount(<Count />)
    expect(said(page.tree)).toContain('loading 0')
    answer(4)
    await vi.waitFor(() => expect(said(page.tree)).toContain('count 4'))
    await page.press('Add')
    expect(said(page.tree)).toContain('count 5')
    // Made on the revision it read (API 0.1.16): nothing was kept, revision 0.
    expect(host.calls.filter((call) => call.member === 'storage.set').map((call) => call.args)).toEqual([['count', 5, { ifRevision: 0 }]])
    await page.unmount()
  })

  it('56. useStored: another key starts afresh, its initial value until it is read, and while nothing is kept there', async () => {
    host = createMockHost({ side: 'client', manifest: { permissions: { storage: {} } }, answers: { 'storage.get': (key: string) => (key === 'a' ? 4 : undefined) } })
    function Keyed() {
      const [key, setKey] = useState('a')
      const [count, , loading] = useStored(key, 0)
      return (
        <Stack>
          <Text>{`${key} ${count} ${loading ? 'loading' : 'read'}`}</Text>
          <Button title="B" onPress={() => setKey('b')} />
        </Stack>
      )
    }
    const page = await mount(<Keyed />)
    await vi.waitFor(() => expect(said(page.tree)).toContain('a 4 read'))
    await page.press('B')
    await vi.waitFor(() => expect(said(page.tree)).toContain('b 0 read'))
    await page.unmount()
  })
})
