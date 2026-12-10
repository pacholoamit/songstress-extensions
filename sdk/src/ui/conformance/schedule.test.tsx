import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Button, Stack, Text, useState } from '../../ui'
import { find, handlerOf, settled, stage, type Stage } from './harness'

// Conformance cases 43 to 46 (design section 9): scheduling, on the test
// runner's fake timers.

let on: Stage
beforeEach(() => {
  vi.useFakeTimers()
  on = stage()
})
afterEach(async () => {
  await on.end()
  vi.useRealTimers()
})

function Counter() {
  const [count, setCount] = useState(0)
  return (
    <Stack>
      <Text>{`Count ${count}`}</Text>
      <Button title="Add" onPress={() => setCount((was) => was + 1)} />
      <Button title="Same" onPress={() => setCount((was) => was)} />
    </Stack>
  )
}

const words = (tree: unknown) => find(tree, (node) => node.type === 'text')?.text
const renders = (on: Stage) => on.pushes.filter((push) => push.tree !== undefined)

describe('scheduling', () => {
  it('43. however often state changes, flushes are 33 ms apart: 200 changes in 500 ms are 16 posts, and one after the last', async () => {
    const page = on.register(() => <Counter />)
    const first = await on.mount(page)
    const add = handlerOf(first.tree, 'Add')
    for (let at = 1; at <= 200; at++) {
      await on.event(page, add, null, at)
      await vi.advanceTimersByTimeAsync(2.5)
    }
    await vi.advanceTimersByTimeAsync(100)
    expect(renders(on).length).toBeLessThanOrEqual(Math.ceil(500 / 33) + 1)
    expect(words(renders(on).at(-1)?.tree)).toBe('Count 200')
  })

  it('44. one flush serves two mounts', async () => {
    const page = on.register(() => <Counter />)
    const one = await on.mount(page, 'page:target#1')
    const two = await on.mount(page, 'page:target#2')
    await on.event(page, handlerOf(one.tree, 'Add'), null, 1, 'page:target#1')
    await on.event(page, handlerOf(two.tree, 'Add'), null, 1, 'page:target#2')
    await vi.advanceTimersByTimeAsync(34)
    expect(renders(on).map((push) => push.mount).sort()).toEqual(['page:target#1', 'page:target#2'])
  })

  it('45. with a push unanswered, a newer tree waits, and only the newest goes when the answer comes', async () => {
    const page = on.register(() => <Counter />)
    const first = await on.mount(page)
    const add = handlerOf(first.tree, 'Add')
    on.hold()
    for (let at = 1; at <= 3; at++) {
      await on.event(page, add, null, at)
      await vi.advanceTimersByTimeAsync(34)
    }
    expect(renders(on).map((push) => words(push.tree))).toEqual(['Count 1'])
    await on.release()
    await settled()
    expect(renders(on).map((push) => [push.n, words(push.tree)])).toEqual([
      [2, 'Count 1'],
      [4, 'Count 3'],
    ])
  })

  it('45, again: an ack that comes while a newer tree waits goes with that tree, never in its place', async () => {
    const page = on.register(() => <Counter />)
    const first = await on.mount(page)
    on.hold()
    await on.event(page, handlerOf(first.tree, 'Add'), null, 1)
    await vi.advanceTimersByTimeAsync(34)
    await on.event(page, handlerOf(first.tree, 'Add'), null, 2)
    await vi.advanceTimersByTimeAsync(34)
    await on.event(page, handlerOf(first.tree, 'Same'), null, 3)
    await vi.advanceTimersByTimeAsync(34)
    await on.release()
    await settled()
    expect(renders(on).map((push) => words(push.tree))).toEqual(['Count 1', 'Count 2'])
    expect(on.pushes.at(-1)).toMatchObject({ n: 3, ack: 3 })
  })

  it('46. a flush with nothing dirty posts nothing', async () => {
    const page = on.register(() => <Counter />)
    const first = await on.mount(page)
    await vi.advanceTimersByTimeAsync(100)
    await on.event(page, handlerOf(first.tree, 'Same'))
    await vi.advanceTimersByTimeAsync(100)
    expect(on.pushes).toEqual([])
  })
})
