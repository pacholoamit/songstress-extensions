import { createMockHost, mount } from 'songstress/testing'
import { expect, it, vi } from 'vitest'
import manifest from '../../../songstress.json'
import { Counter } from './counter'

const words = (tree: unknown) => JSON.stringify(tree)

it('counts each press, and follows a write made elsewhere', async () => {
  const host = createMockHost({ manifest, side: 'client' })
  // Mounted as an app mounts it; `tree` is what the app reads.
  const counter = await mount(<Counter />)
  await vi.waitFor(() => expect(words(counter.tree)).toContain('Counted 0'))

  // A press by its title, its label or its key; each answers the
  // action the app would carry out next.
  for (const _ of [1, 2, 3]) await counter.press('Add one')
  expect(words(counter.tree)).toContain('Counted 3')

  // A write by server code, or the member's other app, reaches it.
  await host.setStored('lesson/mount', 10)
  expect(words(counter.tree)).toContain('Counted 10')
  expect(counter.error).toBeUndefined()

  await counter.unmount()
  host.remove()
})
