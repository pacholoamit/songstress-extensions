import { API_PERMISSIONS } from 'songstress'
import { createMockHost, type MockHost } from 'songstress/testing'
import { afterEach, expect, it, vi } from 'vitest'
import manifest from '../../songstress.json'
import { courseLesson } from './course'
import { lessonContext, PHONE } from './testing'
import { walk } from './walk'

// A client register whose permission the member has not given does not stop
// Playground's client entry in an app. The apps' sandbox (release-R3,
// packages/app/src/features/extensions/sandbox/prelude.js, `call`, lines
// 143 to 152; the same prelude runs in the phones' web view) answers such a
// call by its kind:
//   - a hook: taken unheard (`unheard`, lines 116 to 123): an inert
//     Disposable, one warning in the log, and the entry started again with
//     the hook once the member says yes (sandboxes.ts, lines 366 to 377);
//   - any other register: permission-denied, thrown in the call (none of the
//     client's registers needs a permission: members.ts, lines 28 to 104);
//   - any other call: a promise that rejects with permission-denied.
// The mock refuses only a permission the manifest does not ask for, and then
// throws for a hook as a server does, so it cannot hold "asked, and not given
// yet" (a mock gap). This test puts the app's answer between the SDK and the
// mock, for each permission in turn, and loads the client entry under it.

const HOST = Symbol.for('songstress.host')

interface Bridge {
  call(member: string, args: unknown[]): unknown
}

type Slot = { [HOST]?: Bridge }

/** The app's answer to a call that needs `permission`, which the member has not given (prelude.js `call`). */
function appWithout(permission: string, mock: Bridge): Bridge {
  const refusal = (member: string) => Object.assign(new Error(`${member} needs the ${permission} permission`), { name: 'SongstressError', code: 'permission-denied' })
  return {
    call(member, args) {
      if (API_PERMISSIONS.client[member] !== permission) return mock.call(member, args)
      if (member.startsWith('hooks.')) return Object.freeze({ dispose() {} })
      if (member.endsWith('.register') || member.endsWith('.onChange')) throw refusal(member)
      return Promise.reject(refusal(member))
    },
  }
}

let host: MockHost | undefined
let mock: Bridge | undefined

afterEach(() => {
  if (mock) (globalThis as Slot)[HOST] = mock
  host?.remove()
  host = undefined
  mock = undefined
})

/** Playground's client entry loaded in an app, with `permission` not given when one is named. */
async function clientWithout(permission?: string): Promise<MockHost> {
  host = createMockHost({ manifest, side: 'client' })
  mock = (globalThis as Slot)[HOST]
  if (permission !== undefined && mock) (globalThis as Slot)[HOST] = appWithout(permission, mock)
  vi.resetModules()
  await import('../client')
  return host
}

/** What the entry registered as it loaded: each register's member and, where it takes one, its id. */
const registeredAtLoad = (on: MockHost) =>
  on.calls.filter(({ member }) => member.startsWith('hooks.') || member.endsWith('.register') || member.endsWith('.onChange')).map(({ member, args }) => `${member} ${typeof args[0] === 'string' ? args[0] : ''}`.trim())

it('registers its pages and hooks as it loads, where the member gave every permission', async () => {
  const all = registeredAtLoad(await clientWithout())
  expect(all).toEqual(expect.arrayContaining(['ui.pages.register home', 'ui.pages.register lesson', 'hooks.onFavorite', 'hooks.onNavigate']))
  // The two of them the member says yes to for themselves (members.ts, lines 31 and 34).
  expect([API_PERMISSIONS.client['hooks.onFavorite'], API_PERMISSIONS.client['hooks.onNavigate']]).toEqual(['listening.read', 'listening.read'])
})

it.each(Object.keys(manifest.permissions))('loads the client entry with %s not given, and registers all that does not need it', async (permission) => {
  const all = registeredAtLoad(await clientWithout())
  host?.remove()
  const without = await clientWithout(permission)
  const needs = (entry: string) => API_PERMISSIONS.client[entry.split(' ')[0] ?? ''] === permission
  // What needs it at load is a hook alone, which an app takes unheard: never a register that throws.
  expect(all.filter(needs).every((entry) => entry.startsWith('hooks.')), all.filter(needs).join(', ')).toBe(true)
  expect(registeredAtLoad(without)).toEqual(all.filter((entry) => !needs(entry)))
  const page = await without.mount('page', 'lesson', lessonContext('app-events', PHONE))
  await walk(page, [{ expect: 'text', text: courseLesson('app-events')?.title ?? 'app-events' }])
  await page.unmount()
})
