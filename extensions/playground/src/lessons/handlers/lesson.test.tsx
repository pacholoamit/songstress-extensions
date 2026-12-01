import { songstress } from 'songstress/server'
import { createMockHost, type MockHost } from 'songstress/testing'
import { afterEach, expect, it, vi } from 'vitest'
import manifest from '../../../songstress.json'
import { clientHost, lessonContext } from '../../kit/testing'
import { showsDone, wordsOf } from '../../kit/tree'
import { walk } from '../../kit/walk'
import { lesson } from './lesson'

// The lesson walked as a person takes it. Its command runs on the server: the
// server's part is run on a server's mock host, and in the app's the command
// keeps what the server's would, as a write by server code reaches the page.

let host: MockHost | undefined

afterEach(() => host?.remove())

/** What the server's command keeps for the member, and answers, for an input. */
async function onTheServer(input: { knob: string; value: boolean }) {
  host = createMockHost({ manifest, side: 'server' })
  vi.resetModules()
  await import('../../server')
  const outcome = await host.run('handlers-echo', input, { source: 'action' })
  const kept = await songstress.storage.get('lesson/handlers', { userId: 'member' })
  host.remove()
  return { outcome, kept }
}

it('keeps the value the action handed over, and answers a toast', async () => {
  expect(await onTheServer({ knob: 'loud', value: true })).toEqual({
    outcome: { action: { type: 'toast', message: 'Loud' } },
    kept: { loud: true, input: { knob: 'loud', value: true } },
  })
})

it('is done once the function and the command have each heard a switch', async () => {
  const kept = new Map<string, unknown>()
  for (const value of [true, false]) kept.set(String(value), (await onTheServer({ knob: 'loud', value })).kept)

  const app = clientHost()
  host = app
  vi.resetModules()
  await import('../../client')
  // In the app, the command is the server's: what it keeps reaches the page.
  songstress.commands.register<{ value: boolean }>('handlers-echo', async (input) => {
    await app.setStored('lesson/handlers', kept.get(String(input.value)) as never)
  })
  const page = await app.mount('page', 'lesson', lessonContext('handlers'))
  await walk(page, [{ expect: 'text', text: 'The command has heard nothing yet' }])
  expect(wordsOf(page.tree)).toContain('{"type":"invoke","command":"handlers-echo","input":{"knob":"loud","value":true}}')
  await walk(page, lesson.test, { host: app })
  expect(wordsOf(page.tree)).toContain('{"type":"invoke","command":"handlers-echo","input":{"knob":"loud","value":false}}')
  await page.unmount()
})

it('is not done by the function alone', async () => {
  host = clientHost()
  vi.resetModules()
  await import('../../client')
  const page = await host.mount('page', 'lesson', lessonContext('handlers'))
  await walk(page, [{ expect: 'text', text: 'The command has heard nothing yet' }, { change: 'Bright, by a function', to: true }])
  expect(showsDone(page.tree)).toBe(false)
  await page.unmount()
})
