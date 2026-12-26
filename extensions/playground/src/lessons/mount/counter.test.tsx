import { createMockHost, mount } from 'songstress/testing'
import { expect, it } from 'vitest'
import manifest from '../../../songstress.json'
import { Counter } from './counter'

const words = (drawn: unknown) => JSON.stringify(drawn)

it('counts each press, and follows a write made elsewhere', async () => {
  const host = createMockHost({ manifest, side: 'client' })
  // Mounted as an app mounts it; `drawn` is what the app shows. What it
  // reads comes later: wait for the words, never for a time.
  const counter = await mount(<Counter />)
  await counter.until(({ drawn }) => words(drawn).includes('Counted 0'))

  // A press by its title, its label or its key; each answers the
  // action the app would carry out next.
  let changes = 0
  const told = counter.subscribe(() => { changes += 1 })
  for (const _ of [1, 2, 3]) await counter.press('Add one')
  expect(words(counter.drawn)).toContain('Counted 3')
  expect(changes).toBe(3)
  told.dispose()

  // A write by server code, or the member's other app, reaches it.
  await host.setStored('lesson/mount', 10)
  expect(words(counter.drawn)).toContain('Counted 10')
  expect(counter.error).toBeUndefined()

  await counter.unmount()
  host.remove()
})
