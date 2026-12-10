import type { SignInHandler } from 'songstress/server'
import { songstress } from 'songstress/server'
import type { MockHost } from 'songstress/testing'
import { afterEach, expect, it, vi } from 'vitest'
import { clientHost, lessonContext, serverHost } from '../../kit/testing'
import { showsDone } from '../../kit/tree'
import { walk } from '../../kit/walk'
import { lesson } from './lesson'

// The lesson walked as a person takes it. The member signs in and out on
// Playground's settings page: the two halves run on a mock server, and what
// they kept reaches the lesson page as a write of server code's does.

let host: MockHost | undefined

afterEach(() => host?.remove())

const BACK = 'https://music.example/api/songstress/extensions/v1/sign-in/return'
const ana = { userId: 'ana' }

it('sends the member straight back with a code, keeps a token for them, and forgets it on signing out', async () => {
  vi.resetModules()
  host = await serverHost()
  const handler = host.registered<SignInHandler>('signIn.register')
  const page = await handler.start({ redirectUrl: BACK, state: 'one time', ...ana })
  expect(page.url).toBe(`${BACK}?state=one%20time&code=practice`)
  expect(await handler.finish({ url: page.url, redirectUrl: BACK, ...ana })).toEqual({ account: 'Practice account' })
  expect(await songstress.secrets.get('practice-token', ana)).toMatch(/^practice-\d+$/)
  expect(await songstress.storage.get('lesson/sign-in', ana)).toEqual({ signedIn: true })
  expect(await host.run('sign-in-check', undefined, { ...ana, source: 'settings' })).toEqual({ action: { type: 'toast', message: 'Signed in to the practice service' } })
  await handler.signOut?.(ana)
  expect(await songstress.secrets.get('practice-token', ana)).toBeUndefined()
  expect(await songstress.storage.get('lesson/sign-in', ana)).toEqual({ signedIn: false })
})

it('refuses an address that came back without the practice code', async () => {
  vi.resetModules()
  host = await serverHost()
  const handler = host.registered<SignInHandler>('signIn.register')
  await expect(handler.finish({ url: `${BACK}?state=s&error=denied`, redirectUrl: BACK, ...ana })).rejects.toMatchObject({ code: 'sign-in-required' })
})

it('is done once the member signed in, then out', async () => {
  const app = clientHost()
  host = app
  vi.resetModules()
  await import('../../client')
  const page = await app.mount('page', 'lesson', lessonContext('sign-in'))
  const answers = {
    'sign in': () => app.setStored('lesson/sign-in', { signedIn: true }),
    'sign out': () => app.setStored('lesson/sign-in', { signedIn: false }),
  }
  await walk(page, lesson.test.slice(0, 3), { host: app, app: answers })
  expect(showsDone(page.tree)).toBe(false)
  await walk(page, lesson.test.slice(3), { host: app, app: answers })
  await page.unmount()
})
