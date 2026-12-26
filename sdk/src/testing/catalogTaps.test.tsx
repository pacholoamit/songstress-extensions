import { readFileSync } from 'node:fs'
import { afterEach, describe, expect, it } from 'vitest'
import type { Destination } from '../api/index'
import { songstress as client } from '../client'
import { createMockHost, mount, type MockHost, type MockManifest } from '../testing'
import { Button } from '../ui'

// Which of Songstress's pages of what a source finds a tap may open: the table the server is held to as well
// (testdata/data/catalog-taps.json).

interface Table {
  providers: Record<string, { id: string; types: string[] }[]>
  cases: { name: string; to: Extract<Destination, { catalog: string }>; opens: boolean }[]
}

const TABLE = JSON.parse(readFileSync(new URL('../../testdata/data/catalog-taps.json', import.meta.url), 'utf8')) as Table
const MANIFEST = { name: 'Taps', contributes: { providers: TABLE.providers } } as unknown as MockManifest

let host: MockHost | undefined
afterEach(() => host?.remove())

const press = async (to: Destination) => {
  const page = await mount(<Button title="Open" onPress={{ type: 'navigate', to }} />)
  return page.press('Open').finally(() => page.unmount())
}

describe('a tap that opens Songstress’s page of what a source finds', () => {
  for (const { name, to, opens } of TABLE.cases) {
    it(`${name}: ${opens ? 'opens' : 'fails the test, in words'}`, async () => {
      host = createMockHost({ side: 'client', manifest: MANIFEST })
      host.press()
      if (opens) {
        await press(to)
        await client.ui.navigate(to)
        expect(host.navigated).toEqual([to, to])
        return
      }
      const said = `Taps has no source "${to.source}" that looks ${to.catalog === 'playlist' ? 'a' : 'an'} ${to.catalog} up`
      await expect(press(to)).rejects.toThrow(said)
      await expect(client.ui.navigate(to)).rejects.toThrow(said)
      expect(host.navigated).toEqual([])
    })
  }

  it('without a manifest every one opens, as nothing says what the extension declares', async () => {
    host = createMockHost({ side: 'client' })
    await press({ catalog: 'album', source: 'elsewhere', id: '1' })
    expect(host.navigated).toEqual([{ catalog: 'album', source: 'elsewhere', id: '1' }])
  })
})
