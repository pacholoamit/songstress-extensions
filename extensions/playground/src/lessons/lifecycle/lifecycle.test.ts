import { createMockHost } from 'songstress/testing'
import { expect, it, vi } from 'vitest'
import manifest from '../../../songstress.json'

// #region example
const { version } = manifest
const at = '2026-12-26T10:00:00Z'

it('keeps what it was told, and answers nothing while it is off', async () => {
  const host = createMockHost({ manifest, side: 'server' })
  const log = vi.spyOn(console, 'log').mockReturnValue(undefined)
  vi.resetModules()
  await import('./server')
  await host.emit('onInstall', { version, at })
  expect(await host.run('lifecycle-read'))
    .toEqual({ value: { installed: { version, at } } })

  // Switched off: onDisable is told, then all it registered is gone.
  await host.disable()
  expect(log).toHaveBeenCalledWith(
    `Playground ${version} is being switched off`)
  await expect(host.run('lifecycle-read')).rejects.toThrow('registered')

  // Switched on: the code runs again from the top, then onEnable is told.
  vi.resetModules()
  await import('./server')
  await host.emit('onEnable', { version, at })
  expect(await host.run('lifecycle-read')).toEqual({ value: {
    installed: { version, at }, enabled: { version, at } } })
  log.mockRestore()
  host.remove()
})
// #endregion
