import { createMockHost, mount, type MockHost } from 'songstress/testing'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import manifest from '../../songstress.json'
import type { Grants } from './grants'
import { Needs } from './Needs'
import { wordsOf } from './tree'

// A lesson whose permission is missing says so, and who allows it. Until the
// SDK answers Playground's own grants (G1), the test answers them here.

const grants = vi.hoisted(() => ({ now: undefined as Grants | undefined }))
vi.mock('./grants', async (original) => ({ ...(await original<typeof import('./grants')>()), readGrants: async () => grants.now }))

let host: MockHost

beforeEach(() => {
  host = createMockHost({ manifest, side: 'client' })
})

afterEach(() => host.remove())

const REASON = manifest.permissions.storage.reason

it('says nothing while nothing is known, or all is allowed', async () => {
  grants.now = undefined
  const unknown = await mount(<Needs needs={['storage']} />)
  expect(unknown.tree).toEqual({ ok: true, tree: { type: 'detail', children: [] } })
  await unknown.unmount()
  grants.now = { storage: 'granted' }
  const allowed = await mount(<Needs needs={['storage']} />)
  await vi.waitFor(() => expect(wordsOf(allowed.tree)).toEqual([]))
  await allowed.unmount()
})

it("asks for the member's yes, with Playground's reason, where they give it", async () => {
  grants.now = { storage: 'ask-member' }
  const page = await mount(<Needs needs={['storage']} />)
  await vi.waitFor(() => expect(wordsOf(page.tree)).toEqual(['This lesson needs your yes', `${REASON} Say yes in Settings ▸ Extensions ▸ Playground.`]))
  await page.unmount()
})

it("names the admin's place when the admin has not allowed it", async () => {
  grants.now = { storage: 'ask-admin' }
  const page = await mount(<Needs needs={['storage']} />)
  await vi.waitFor(() => expect(wordsOf(page.tree)).toEqual(["Your server's admin hasn't allowed this", `${REASON} An admin allows it in Manage ▸ Extensions ▸ Playground.`]))
  await page.unmount()
})
