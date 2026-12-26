import type { PermissionName } from 'songstress'
import { createMockHost, mount, type MockHost } from 'songstress/testing'
import { afterEach, expect, it, vi } from 'vitest'
import manifest from '../../songstress.json'
import { OPEN_PRIVACY } from './grants'
import { Needs } from './Needs'
import { allBut, ASKED } from './testing'
import { wordsOf } from './tree'

// A lesson whose permission is missing says so, and who allows it, as
// host.permissions() answers for the member signed in, read each time the
// lesson shows.

let host: MockHost | undefined

afterEach(() => host?.remove())

/** An app where the admin granted `granted`, and the member said yes to `yes`. */
function app(granted: readonly PermissionName[] = ASKED, yes: readonly PermissionName[] = ASKED) {
  host = createMockHost({ manifest, side: 'client', granted: [...granted] })
  host.setGranted(yes, { userId: 'member' })
  return host
}

const said = (page: { tree: unknown }) => wordsOf(page.tree)

it('says nothing where all it needs is allowed, or it needs nothing', async () => {
  app()
  const allowed = await mount(<Needs needs={['storage', 'listening.read']} />)
  await vi.waitFor(() => expect(host?.calls.some((call) => call.member === 'host.permissions')).toBe(true))
  expect(said(allowed)).toEqual([])
  await allowed.unmount()
  const none = await mount(<Needs needs={undefined} />)
  expect(said(none)).toEqual([])
  await none.unmount()
})

// Every app keeps a member's yes in Settings ▸ Privacy ("Extensions that ask you first"), not on the extension's own
// page in Settings ▸ Extensions, which holds their settings and sign-in: the button opens it at Playground's ask.
it("asks for the member's yes, with Playground's reason, and leads to where they give it", async () => {
  app(ASKED, [])
  const page = await mount(<Needs needs={['listening.read']} />)
  await page.until(() => said(page).length > 0)
  expect(said(page)).toEqual(['This lesson needs your yes', `${manifest.permissions['listening.read'].reason} Say yes in Settings ▸ Privacy.`])
  expect(await page.press('Open Privacy')).toEqual(OPEN_PRIVACY)
  await page.unmount()
})

it("asks for the player's yes the same way: it is each member's to let", async () => {
  app(ASKED, ASKED.filter((name) => name !== 'player.control'))
  const page = await mount(<Needs needs={['player.control']} />)
  await page.until(() => said(page).length > 0)
  expect(said(page)).toContain(`${manifest.permissions['player.control'].reason} Say yes in Settings ▸ Privacy.`)
  await page.unmount()
})

it("names the admin's place, with no button, when the admin has not allowed it", async () => {
  app(allBut('storage'))
  const page = await mount(<Needs needs={['storage']} />)
  await page.until(() => said(page).length > 0)
  expect(said(page)).toEqual(["Your server's admin hasn't allowed this", `${manifest.permissions.storage.reason} An admin allows it in Manage ▸ Extensions ▸ Playground.`])
  await page.unmount()
})

it('reads it again each time the lesson shows', async () => {
  const on = app(ASKED, [])
  const before = await mount(<Needs needs={['listening.read']} />)
  await before.until(() => said(before).includes('This lesson needs your yes'))
  await before.unmount()
  on.setGranted(ASKED, { userId: 'member' })
  const after = await mount(<Needs needs={['listening.read']} />)
  await vi.waitFor(() => expect(on.calls.filter((call) => call.member === 'host.permissions')).toHaveLength(2))
  expect(said(after)).toEqual([])
  await after.unmount()
})
