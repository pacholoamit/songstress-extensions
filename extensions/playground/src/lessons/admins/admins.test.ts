import { createMockHost } from 'songstress/testing'
import { expect, it, vi } from 'vitest'
import manifest from '../../../songstress.json'

it('runs the admins’ command for an admin alone', async () => {
  // Ana is an admin of this mock server, Ben is not. Left out, nobody is.
  const host = createMockHost({ manifest, side: 'server', admins: ['ana'] })
  vi.resetModules()
  await import('./server')
  const run = (command: string, userId: string) =>
    host.run(command, undefined, { userId, source: 'settings' })

  expect(await run('admins-any', 'ben')).toMatchObject({
    value: 'It ran for you, as for any member',
  })
  expect(await run('admins-only', 'ana')).toMatchObject({
    value: 'It ran: you are an admin of this server',
  })

  // Refused as Songstress refuses it, before the handler hears of it.
  await expect(run('admins-only', 'ben'))
    .rejects.toMatchObject({ code: 'permission-denied' })
  host.remove()
})
