import { createMockHost } from 'songstress/testing'
import { expect, it, vi } from 'vitest'
import manifest from '../../../songstress.json'
import { greetingOf, TEST_WELCOME } from './greet'

it('greets the member with the welcome line, and keeps it', async () => {
  // A mock server: given the manifest, it refuses what Songstress would;
  // `settings` is what the code's settings.get answers.
  const host = createMockHost({
    manifest, side: 'server', settings: { welcome: TEST_WELCOME },
  })
  // Imported after the host, so the code registers on it.
  vi.resetModules()
  await import('./server')
  expect(host.registered('commands.register', 'mock-host-greet')).toBeTypeOf(
    'function')

  // Run as a person's press would run it, for the member named.
  const outcome = await host.run('mock-host-greet', { name: 'Ana' },
    { userId: 'ana', source: 'action' })
  expect(outcome).toEqual({ value: greetingOf(TEST_WELCOME, 'Ana') })

  // What the code asked Songstress for, in order; nothing of the network.
  expect(host.calls.map((call) => call.member)).toEqual(
    ['commands.register', 'settings.get', 'storage.set'])
  expect(host.requests).toEqual([])

  // Later calls throw no-host again.
  host.remove()
})
