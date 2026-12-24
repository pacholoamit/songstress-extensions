import { API_PERMISSIONS, type PermissionName } from 'songstress'
import { songstress } from 'songstress/client'
import { createMockHost, type MockHost } from 'songstress/testing'
import { afterEach, expect, it, vi } from 'vitest'
import manifest from '../../songstress.json'
import { courseLesson } from './course'
import { allBut, ASKED, lessonContext, PHONE } from './testing'
import { walk } from './walk'

// A client register whose permission is not given registers nothing in an
// app (API 0.1.17: it is unheard, said once in the log), and the rest of
// Playground's client entry runs. Once the permission is given, the app
// starts the entry again and the register lands. Each of the manifest's
// permissions in turn: withheld by the member, for the five each member says
// yes to, else by the admin.

const MEMBER = 'member'

let host: MockHost | undefined

afterEach(() => {
  host?.remove()
  host = undefined
})

/** Playground's client entry started again, as the app starts it when a grant changes. */
async function start(): Promise<void> {
  vi.resetModules()
  await import('../client')
}

/** Withholds `permission` where it is given: the member's own yes when it is theirs to give, else the admin's grant. */
async function withhold(on: MockHost, permission: PermissionName): Promise<'member' | 'admin'> {
  on.setGranted(allBut(permission), { userId: MEMBER })
  if ((await songstress.host.permissions())[permission] === 'ask-member') return 'member'
  on.setGranted(ASKED, { userId: MEMBER })
  on.setGranted(allBut(permission))
  return 'admin'
}

/** The client entry's registers, as the manifest declares them: its pages and its hooks. */
const { contributes } = manifest
const REGISTERS: readonly { member: string; id?: string }[] = [
  ...contributes.pages.filter((page) => page.render !== 'server').map(({ id }) => ({ member: 'ui.pages.register', id })),
  ...manifest.hooks.client.map((hook) => ({ member: `hooks.${hook}` })),
]

/** Whether the entry registered `member` (`id`) as it started. */
const lands = (on: MockHost, { member, id }: { member: string; id?: string }) => {
  try {
    on.registered(member, id)
    return true
  } catch {
    return false
  }
}

/** The registers the client entry made as it started, by member and id. */
const landed = (on: MockHost) => REGISTERS.filter((register) => lands(on, register)).map(({ member, id }) => `${member} ${id ?? ''}`.trim())

/** The ones that need `permission` (the SDK's table, which the host checks grants by). */
const needing = (permission: PermissionName) => REGISTERS.filter(({ member }) => API_PERMISSIONS.client[member] === permission).map(({ member, id }) => `${member} ${id ?? ''}`.trim())

it('registers its pages and the hooks its lessons listen for at once, where every permission is given', async () => {
  host = createMockHost({ manifest, side: 'client' })
  await start()
  expect(landed(host)).toEqual(expect.arrayContaining(['ui.pages.register home', 'ui.pages.register lesson', 'hooks.onFavorite', 'hooks.onNavigate']))
  // What it registers as it starts needs one permission at most: the member's yes to listening.read.
  expect(ASKED.flatMap(needing)).toEqual(needing('listening.read'))
  expect(needing('listening.read')).toEqual(expect.arrayContaining(['hooks.onFavorite', 'hooks.onNavigate']))
})

it.each(ASKED)('starts the client entry with %s not given, registers all that does not need it, and the rest once given', async (permission) => {
  const on = createMockHost({ manifest, side: 'client' })
  host = on
  await start()
  const all = landed(on)
  const who = await withhold(on, permission)
  await start()
  expect(landed(on)).toEqual(all.filter((entry) => !needing(permission).includes(entry)))
  const page = await on.mount('page', 'lesson', lessonContext('app-events', PHONE))
  await walk(page, [{ expect: 'text', text: courseLesson('app-events')?.title ?? 'app-events' }])
  await page.unmount()
  // Given now: the app starts the entry again, and what needed it registers.
  on.setGranted(ASKED, who === 'member' ? { userId: MEMBER } : {})
  await start()
  expect(landed(on)).toEqual(all)
})
