import { PROVIDER_KINDS } from 'songstress/manifest'
import { createMockHost, type MockHost } from 'songstress/testing'
import { afterEach, expect, it, vi } from 'vitest'
import manifest from '../../../songstress.json'
import { clientHost, lessonContext, PHONE, serverHost } from '../../kit/testing'
import { liveWordsOf, named, showsDone } from '../../kit/tree'
import { walk } from '../../kit/walk'
import { declared, KINDS } from './kinds'
import { lesson } from './lesson'

// The lesson walked as a person takes it, on a mock app: each kind as the
// manifest declares it, and a failure made and read. Its source runs in
// place in the five lessons after it.

let host: MockHost | undefined

afterEach(() => host?.remove())

async function lessonPage(client = lessonContext('providers')) {
  host = clientHost()
  vi.resetModules()
  await import('../../client')
  return host.mount('page', 'lesson', client)
}

it('is done once three kinds were seen, with Playground’s own declaration of each', async () => {
  const page = await lessonPage()
  await walk(page, lesson.test.slice(0, 3))
  expect(showsDone(page.tree)).toBe(false)
  expect(liveWordsOf(page.tree)).toContain('Two of three kinds seen')
  expect(liveWordsOf(page.tree).join('\n')).toContain('"lyrics": [')
  await walk(page, lesson.test.slice(3))
  await page.unmount()
})

it('opens the lesson that runs a kind, and makes a failure to read, on a phone too', async () => {
  const page = await lessonPage(lessonContext('providers', PHONE))
  await walk(page, [{ choose: 'Kind', option: 'lyrics' }])
  expect(await page.press('Run it in Lyrics sources')).toEqual({ type: 'navigate', to: { page: 'lesson', params: { lesson: 'provider-lyrics' } } })
  await walk(page, [{ choose: 'A failure', option: 'rate-limited' }, { expect: 'text', text: 'It asks to slow down: Songstress waits retryAfterS' }])
  expect(liveWordsOf(page.tree)).toContain('code: rate-limited\nretryAfterS: 60\nmessage: For the server’s log: never a token or a signed address')
  await walk(page, [{ choose: 'A failure', option: 'unavailable' }])
  expect(liveWordsOf(page.tree).join('\n')).toContain('retryAfterS: not given')
  expect(named(page.tree, 'Kind')?.options).toHaveLength(11)
  await page.unmount()
})

it('declares one practice source under every kind, each run in place by a lesson of this track', () => {
  for (const kind of PROVIDER_KINDS) {
    expect(JSON.parse(declared(kind))[kind]).toMatchObject([{ id: 'playground', name: 'Playground practice' }])
    expect(KINDS[kind].lesson.track).toBe('providers')
  }
})

it('lets every other lesson’s server code run where the admin did not grant providers', async () => {
  // On the mock, a permission the manifest does not ask for is refused as one nobody granted is in Songstress.
  const { providers: _left, ...permissions } = manifest.permissions
  host = createMockHost({ manifest: { ...manifest, permissions }, side: 'server' })
  vi.resetModules()
  await import('../../server')
  expect(() => host?.provider('search', 'playground')).toThrow()
  // The secrets lesson comes after the Providers track in the entry.
  expect(host.registered('commands.register', 'secrets-forget')).toBeTypeOf('function')
})

it('runs only a practice part’s own methods, never one an object inherits', async () => {
  vi.resetModules()
  host = await serverHost()
  for (const [part, method] of [['catalogue', 'toString'], ['__proto__', 'valueOf'], ['constructor', 'call'], ['scrobble', 'hasOwnProperty']]) {
    await expect(host.run('provider-run', { part, method, args: [] })).rejects.toThrow('Playground has no practice')
  }
})
