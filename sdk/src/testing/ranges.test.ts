import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { API_VERSION } from '../version'
import { createMockHost, type MockHostOptions } from '../testing'

/** Where an extension runs, by its engines.songstress: the mock host stands in for no server and no app that would
 * not run it (SPEC.md, section 14). */

interface RangeCase {
  readonly name: string
  readonly engines: string
  readonly server: string
  readonly app: readonly string[]
  readonly runs: string
  readonly client: string | null
}

const table = JSON.parse(readFileSync(new URL('../../testdata/data/api-ranges.json', import.meta.url), 'utf8')) as { readonly cases: readonly RangeCase[] }

const manifest = (songstress: string) => ({ id: 'acme.modern', engines: { songstress } })

/** Makes a mock host and takes it away again: a test looks only at whether it is made. */
const making = (options: MockHostOptions) => () => createMockHost(options).remove()

describe('an extension on a server and in an app its range takes, or does not (testdata/data/api-ranges.json)', () => {
  it.each(table.cases)('the server: $name', ({ engines, server, runs }) => {
    const made = making({ manifest: manifest(engines), versions: { server } })
    if (runs === 'here') expect(made).not.toThrow()
    else expect(made).toThrow(`Songstress would run nothing of this extension: its engines.songstress is "${engines}", and this test's server speaks API ${server}.`)
  })

  // The mock host plays one version of an app; one that says none is of 0.1.17 at most.
  const apps = table.cases.filter((item) => item.client !== null && item.app.length < 2 && item.app[0] !== 'newest')
  it.each(apps)('the app: $name', ({ engines, server, app: [app = '0.1.17'], client }) => {
    const made = making({ side: 'client', manifest: manifest(engines), versions: { app, server } })
    if (client === 'here') expect(made).not.toThrow()
    else expect(made).toThrow(`its engines.songstress is "${engines}", and this test's app speaks API ${app}`)
  })
})

describe('the versions a test does not name', () => {
  it('are this SDK’s own', () => {
    expect(making({ side: 'client', manifest: manifest(`^${API_VERSION}`) })).not.toThrow()
    expect(making({ manifest: manifest('^99.0.0') })).toThrow(`this test's server speaks API ${API_VERSION}`)
  })

  it('hold nothing back where the manifest names no range, or is not given', () => {
    for (const side of ['server', 'client'] as const) {
      expect(making({ side, versions: { app: '0.1.4', server: '0.1.4' } })).not.toThrow()
      expect(making({ side, manifest: { id: 'acme.modern' }, versions: { app: '0.1.4', server: '0.1.4' } })).not.toThrow()
    }
  })
})

describe('a server from before API 0.1.18', () => {
  it('hands the client entry to any app, as it did', () => {
    const versions = { app: '0.1.16', server: '0.1.17' }
    expect(making({ side: 'client', manifest: manifest('^0.1.17'), versions })).not.toThrow()
    expect(making({ side: 'client', manifest: manifest('^0.1.17'), versions: { app: '0.1.16' } })).toThrow('versions.server')
  })

  it('looks at its own API all the same', () => {
    expect(making({ side: 'client', manifest: manifest('^0.1.18'), versions: { app: '0.1.17', server: '0.1.17' } })).toThrow('Songstress would run nothing of this extension')
  })
})
