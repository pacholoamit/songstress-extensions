import { createMockHost, mount } from 'songstress/testing'
import { expect, it } from 'vitest'
import manifest from '../../../songstress.json'

// #region example
it('keeps a line written offline, and sends it on the way back', async () => {
  // The host first: a store made before it never hears from it.
  const host = createMockHost({ manifest, side: 'client' })
  const { Example, line } = await import('./example')
  const page = await mount(<Example />)
  const shows = (text: string) =>
    page.until(({ drawn }) => JSON.stringify(drawn).includes(text))
  const write = async (text: string) => {
    await page.change('A line to keep', text)
    await page.submit('A line to keep')
    await shows(`Kept: ${text}`)
  }
  await shows('Nothing kept yet')
  await write('At home')
  await shows('Saved on your server')

  // The server is out of reach: the change shows, and waits here.
  await host.offline()
  const landed: string[] = []
  const stop = line.persist.onConfirm(({ text }) => landed.push(text))
  await write('On the train')
  await shows('not on the server yet')
  expect(line.persist.hasConfirmed()).toBe(false)

  // The connection is back: the app sends what waited.
  await host.reconnect()
  await shows('Saved on your server')
  expect(landed).toEqual(['On the train'])
  stop()
  host.remove()
})
// #endregion
