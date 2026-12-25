import { readFileSync } from 'node:fs'
import { afterEach, describe, expect, it } from 'vitest'
import type { SettingValue } from '../api/index'
import { songstress as client } from '../client'
import { songstress as server } from '../server'
import { createMockHost, type MockHost } from '../testing'

// What a value kept from before an update reads as, once the setting is declared another way (SPEC.md, section 5),
// held to the table the server and the apps are held to (testdata/data/kept-settings.json).

interface Case {
  readonly name: string
  readonly kept: SettingValue
  readonly now: object
  readonly reads?: SettingValue
}

const { cases } = JSON.parse(readFileSync(new URL('../../testdata/data/kept-settings.json', import.meta.url), 'utf8')) as { readonly cases: readonly Case[] }

const AT = '2026-12-24T08:00:00Z'

let host: MockHost
afterEach(() => host.remove())

const HOSTS = [
  { whose: 'the server’s', side: 'server', scope: 'server', get: () => server.settings.get('mode') },
  { whose: 'a member’s own', side: 'server', scope: 'user', get: () => server.settings.get('mode', { userId: 'ada' }) },
  { whose: 'a device’s', side: 'client', scope: 'device', get: () => client.settings.get('mode') },
] as const

describe.each(HOSTS)('a kept setting, $whose', ({ side, scope, get }) => {
  const playing = (kept: SettingValue, now: object) => {
    host = createMockHost({ side, settings: { mode: kept }, manifest: { contributes: { settings: [{ key: 'mode', title: 'Mode', scope, ...now }] } } })
  }

  it.each(cases)('$name', async ({ kept, now, reads }) => {
    playing(kept, now)
    expect(await get()).toBe(reads)
  })

  it('is read as given where its manifest says nothing of its type', async () => {
    playing('grid', { default: 'auto' })
    expect(await get()).toBe('grid')
  })
})

it('a required setting that no longer takes what is kept is empty', async () => {
  host = createMockHost({
    settings: { mode: 'grid' },
    manifest: {
      permissions: { 'library.read': {} },
      hooks: { server: ['onScanComplete'] },
      contributes: { settings: [{ key: 'mode', title: 'Mode', scope: 'server', type: 'select', required: true, options: [{ value: 'list', title: 'List' }] }] },
    },
  })
  const heard: number[] = []
  const scanned = (added: number) => host.emit('onScanComplete', { startedAt: AT, finishedAt: AT, added, changed: 0, removed: 0 })
  server.hooks.onScanComplete((scan) => void heard.push(scan.added))
  await expect(scanned(1)).rejects.toThrow('the required setting "mode" is empty')
  await host.setSetting('mode', 'list')
  await scanned(2)
  expect(heard).toEqual([2])
})
