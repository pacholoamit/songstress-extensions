import { songstress } from 'songstress/server'
import type { MockHost } from 'songstress/testing'
import { afterEach, expect, it, vi } from 'vitest'
import { clientHost, lessonContext, serverHost } from '../../kit/testing'
import { walk } from '../../kit/walk'
import { lesson } from './lesson'

// The lesson walked as a person takes it. The commands run on the server: they
// are run on a mock server first, and in the app stand-ins answer as they do,
// the Practice secret setting set as the member sets it in Settings.

let host: MockHost | undefined

afterEach(() => host?.remove())

const ana = { userId: 'ana', source: 'action' as const }

it('keeps a token sealed for the member, tells only lengths, and forgets it', async () => {
  vi.resetModules()
  host = await serverHost({ settings: { practiceSecret: (userId) => (userId === 'ana' ? 'open sesame 1' : undefined) } })
  await host.run('secrets-keep', undefined, ana)
  const token = await songstress.secrets.get('lesson/secrets', { userId: 'ana' })
  expect(token).toMatch(/^practice-/)
  const asked = await host.run('secrets-ask', undefined, ana)
  expect(asked).toEqual({ value: { token: token?.length, setting: 13 } })
  expect(JSON.stringify(asked)).not.toContain('practice-')
  expect(await songstress.secrets.get('lesson/secrets', { userId: 'bo' })).toBeUndefined()
  await host.run('secrets-forget', undefined, ana)
  expect(await host.run('secrets-ask', undefined, ana)).toEqual({ value: { token: 0, setting: 13 } })
})

it('is done once a token was kept, the setting set, and the token forgotten', async () => {
  const app = clientHost()
  host = app
  vi.resetModules()
  await import('../../client')
  const held = { token: 0, setting: 0 }
  songstress.commands.register('secrets-keep', () => {
    held.token = 17
  })
  songstress.commands.register('secrets-forget', () => {
    held.token = 0
  })
  songstress.commands.register('secrets-ask', () => ({ value: { ...held } }))
  const page = await app.mount('page', 'lesson', lessonContext('secrets'))
  await walk(page, lesson.test, {
    host: app,
    app: {
      'set secret': async () => {
        held.setting = 12
      },
    },
  })
  await page.unmount()
})
