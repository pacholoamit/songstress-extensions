import { songstress } from 'songstress/server'
import type { MockHost } from 'songstress/testing'
import { afterEach, expect, it, vi } from 'vitest'
import { clientHost, lessonContext, serverHost } from '../../kit/testing'
import { liveWordsOf, named } from '../../kit/tree'
import { walk } from '../../kit/walk'
import { lesson } from './lesson'
import type { Told } from './example'

// The lesson walked as a person takes it. The hooks are told on a mock server;
// in the app, a stand-in answers what the server's command answered there.

let host: MockHost | undefined

afterEach(() => host?.remove())

const INSTALLED = { version: '1.0.0', at: '2026-12-01T10:00:00Z' }
const UPDATED = { version: '1.1.0', previousVersion: '1.0.0', at: '2026-12-08T10:00:00Z' }
const ENABLED = { version: '1.1.0', at: '2026-12-09T10:00:00Z' }

it('keeps what the extension was told of itself, in its own part, and writes nothing when switched off or removed', async () => {
  vi.resetModules()
  host = await serverHost()
  const log = vi.spyOn(console, 'log').mockImplementation(() => undefined)
  await host.emit('onInstall', INSTALLED)
  await host.emit('onUpdate', UPDATED)
  await host.emit('onEnable', ENABLED)
  const before = await songstress.storage.get('lesson/lifecycle')
  await host.emit('onDisable', ENABLED)
  await host.emit('onUninstall', ENABLED)
  expect(await songstress.storage.get('lesson/lifecycle')).toEqual(before)
  expect(before).toEqual({ installed: INSTALLED, updated: UPDATED, enabled: ENABLED })
  expect(await host.run('lifecycle-read')).toEqual({ value: before })
  expect(log.mock.calls.map(([line]) => line)).toEqual(['Playground 1.1.0 is being switched off', 'Playground 1.1.0 is being removed'])
  log.mockRestore()
})

async function lessonPage(answers: Told[]) {
  const app = clientHost()
  host = app
  vi.resetModules()
  await import('../../client')
  let at = 0
  songstress.commands.register('lifecycle-read', () => ({ value: answers[Math.min(at++, answers.length - 1)] }))
  return app.mount('page', 'lesson', lessonContext('lifecycle'))
}

it('is done once the server answered what it was told', async () => {
  const page = await lessonPage([{ installed: INSTALLED, enabled: ENABLED }])
  await walk(page, lesson.test, { host })
  expect(liveWordsOf(page.tree)).toEqual(expect.arrayContaining(['Installed', '1.0.0, 2026-12-01', 'Not told yet', '1.1.0, 2026-12-09']))
  await page.unmount()
})

it('meets the admin’s row once Playground was switched on again between two answers', async () => {
  const again = { ...ENABLED, at: '2026-12-10T09:00:00Z' }
  const page = await lessonPage([{ enabled: ENABLED }, { enabled: again }])
  await page.press('Ask the server what it was told')
  await page.press('Ask the server what it was told')
  await walk(page, [{ expect: 'text', text: '1.1.0, 2026-12-10' }])
  expect(named(page.tree, 'do-2')?.leading).toMatchObject({ tone: 'success' })
  await page.unmount()
})
