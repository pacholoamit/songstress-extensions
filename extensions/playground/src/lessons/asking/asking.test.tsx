import { songstress } from 'songstress/server'
import { createMockHost, mount } from 'songstress/testing'
import { expect, it, vi } from 'vitest'
import manifest from '../../../songstress.json'
import { Example } from './example'

// #region example
const PICKED = { source: 'pick', answer: 'Reyna' } as const

it('keeps a line written, and nothing of a question closed', async () => {
  const host = createMockHost({ manifest, side: 'server' })
  vi.resetModules()
  await import('./server')
  const page = await mount(<Example />)
  const kept = () =>
    songstress.storage.get('lesson/asking', { userId: 'member' })
  // Picks a friend; the command answers with the next question, an input.
  const ask = async () => {
    await page.press('Write to a friend')
    return (await host.run('asking-picked', undefined, PICKED))?.action
  }

  // The person closes the field for the line: nothing more runs.
  await ask()
  await host.dismiss()
  expect(await kept()).toBeUndefined()

  // They write one: run the command the question names, with its input.
  const line = await ask()
  if (line?.type !== 'input') throw new Error('It asks for no line')
  await host.run(line.command, line.input,
    { source: 'input', answer: 'See you at eight' })
  expect(await kept()).toEqual(
    { to: 'Reyna', said: 'See you at eight', source: 'input' })
  host.remove()
})
// #endregion
