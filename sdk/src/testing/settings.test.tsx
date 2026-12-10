import { afterEach, describe, expect, it } from 'vitest'
import { songstress as client } from '../client'
import { songstress as server } from '../server'
import { Text, useSetting } from '../ui'
import { createMockHost, mount, type MockHost } from '../testing'

// host.setSetting: a setting saved as a person saves one in Settings, and
// told to the code as the apps tell it (sandbox.ts's tellSettingChanged) and
// as the server tells its entry (raise_settings.go).

let host: MockHost | undefined
afterEach(() => {
  host?.remove()
  host = undefined
})

const SETTINGS = [
  { key: 'greeting', type: 'string', title: 'Greeting', scope: 'user' },
  { key: 'token', type: 'secret', title: 'Token', scope: 'server' },
]

function Greeting() {
  return <Text>{useSetting<string>('greeting') ?? 'none yet'}</Text>
}

describe('host.setSetting', () => {
  it('in an app: settings.get answers it, every listener hears it, and what reads it has drawn it', async () => {
    host = createMockHost({ side: 'client', settings: { greeting: 'Hello' }, manifest: { contributes: { settings: SETTINGS } } })
    const heard: unknown[] = []
    client.settings.onChange((change) => void heard.push(['first', change]))
    client.settings.onChange((change) => void heard.push(['second', change]))
    const page = await mount(<Greeting />)
    await host.setSetting('greeting', 'Kumusta')
    expect(await client.settings.get('greeting')).toBe('Kumusta')
    expect(heard).toEqual([
      ['first', { key: 'greeting', value: 'Kumusta' }],
      ['second', { key: 'greeting', value: 'Kumusta' }],
    ])
    expect(JSON.stringify(page.tree)).toContain('Kumusta')
    // The member's own is told; a cleared one is undefined.
    await host.setSetting('greeting', undefined, { userId: 'member' })
    expect(heard.at(-1)).toEqual(['second', { key: 'greeting', value: undefined }])
    await page.unmount()
  })

  it('in an app: a secret, and another member’s own, are told to no code', async () => {
    host = createMockHost({ side: 'client', manifest: { contributes: { settings: SETTINGS } } })
    const heard: unknown[] = []
    client.settings.onChange((change) => void heard.push(change))
    await host.setSetting('token', 'sealed')
    await host.setSetting('greeting', 'Hej', { userId: 'ana' })
    expect(heard).toEqual([])
    expect(await client.settings.get('greeting')).toBeUndefined()
  })

  it('on the server: settings.get answers the server’s and each member’s own, and the entry hears each change', async () => {
    host = createMockHost({ settings: { greeting: (userId) => (userId ? `Hi ${userId}` : 'Hi') }, manifest: { contributes: { settings: SETTINGS } } })
    const heard: unknown[] = []
    server.settings.onChange((change) => void heard.push(change))
    await host.setSetting('greeting', 'Hej', { userId: 'ana' })
    expect(await server.settings.get('greeting', { userId: 'ana' })).toBe('Hej')
    expect(await server.settings.get('greeting', { userId: 'ben' })).toBe('Hi ben')
    await host.setSetting('greeting', 'Hello all')
    expect(await server.settings.get('greeting')).toBe('Hello all')
    // Each member's own stays theirs: one set with setSetting, and one the given function answers.
    expect(await server.settings.get('greeting', { userId: 'ana' })).toBe('Hej')
    expect(await server.settings.get('greeting', { userId: 'ben' })).toBe('Hi ben')
    // A secret is told to the server entry, which reads it; the same value again tells nothing.
    await host.setSetting('token', 'sealed')
    await host.setSetting('token', 'sealed')
    expect(heard).toEqual([
      { key: 'greeting', value: 'Hej', userId: 'ana' },
      { key: 'greeting', value: 'Hello all' },
      { key: 'token', value: 'sealed' },
    ])
  })

  it('in an app: a listener hears what settings.get answers then, this device’s setting cleared its default or no value', async () => {
    const settings = [
      { key: 'room', type: 'string', title: 'Room', scope: 'device', default: 'kitchen' },
      { key: 'loud', type: 'boolean', title: 'Loud', scope: 'device' },
      ...SETTINGS,
    ]
    host = createMockHost({ side: 'client', manifest: { contributes: { settings } } })
    const heard: unknown[] = []
    client.settings.onChange(async (change) => void heard.push([change, await client.settings.get(change.key)]))
    await host.setSetting('room', 'den')
    await host.setSetting('room', undefined)
    await host.setSetting('loud', true)
    await host.setSetting('loud', undefined)
    // The member's own answers over everyone's, so a save of everyone's tells the member's own.
    await host.setSetting('greeting', 'Hej', { userId: 'member' })
    await host.setSetting('greeting', 'Hello all')
    expect(heard).toEqual([
      [{ key: 'room', value: 'den' }, 'den'],
      [{ key: 'room', value: 'kitchen' }, 'kitchen'],
      [{ key: 'loud', value: true }, true],
      [{ key: 'loud', value: undefined }, undefined],
      [{ key: 'greeting', value: 'Hej' }, 'Hej'],
      [{ key: 'greeting', value: 'Hej' }, 'Hej'],
    ])
  })

  it('cleared, a setting answers and is told as its default', async () => {
    const settings = [{ key: 'mode', type: 'select', title: 'Mode', scope: 'server', default: 'auto', options: [{ value: 'auto', title: 'Auto' }, { value: 'manual', title: 'Manual' }] }]
    for (const side of ['client', 'server'] as const) {
      host = createMockHost({ side, settings: { mode: 'manual' }, manifest: { contributes: { settings } } })
      const heard: unknown[] = []
      const api = side === 'client' ? client : server
      api.settings.onChange((change) => void heard.push(change))
      await host.setSetting('mode', undefined)
      expect(await api.settings.get('mode')).toBe('auto')
      expect(heard).toEqual([{ key: 'mode', value: 'auto' }])
      host.remove()
      host = undefined
    }
  })
})
