import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { Button, Stack, Text, useEffect, useState } from '../../ui'
import { CONTEXT, find, handlerOf, stage, type Stage } from './harness'

// Conformance cases 39 to 42 (design section 9): a render that throws.

let on: Stage
beforeEach(() => {
  on = stage()
})
afterEach(() => on.end())

function Breaks({ when }: { when: number }) {
  const [count, setCount] = useState(0)
  if (count >= when) throw new Error(`broke at ${count}`)
  return (
    <Stack>
      <Text>{`count ${count}`}</Text>
      <Button title="Add" onPress={() => setCount((was) => was + 1)} />
    </Stack>
  )
}

describe('a render that throws', () => {
  it('39. a first render that throws answers { error } and hands over no tree', async () => {
    const answer = await on.mount(on.register(() => <Breaks when={0} />))
    expect(answer).toEqual({ $mount: 1, error: { message: 'broke at 0', stack: expect.any(String) } })
    await on.flush()
    expect(on.pushes).toEqual([])
  })

  it('40. a re-render that throws pushes { error }, takes the tree down, and the next context renders afresh with a higher n', async () => {
    const cleaned: string[] = []
    function Watched() {
      useEffect(() => () => void cleaned.push('cleaned'), [])
      return <Breaks when={1} />
    }
    const page = on.register(() => <Watched />)
    const first = await on.mount(page)
    await on.flush()
    await on.event(page, handlerOf(first.tree, 'Add'), null, 1)
    await on.flush()
    await on.flush()
    expect(on.pushes).toEqual([{ $mount: 1, mount: 'page:target#1', error: { message: 'broke at 1', stack: expect.any(String) } }])
    expect(cleaned).toEqual(['cleaned'])
    const again = await on.context(page)
    expect(again.n).toBe(2)
    expect(find(again.tree, (node) => node.type === 'text')?.text).toBe('count 0')
  })

  it('40, again: the mount remade goes on with its handler ids and its ack, so an event from the old tree runs none of the new functions', async () => {
    const ran: string[] = []
    let remade = false
    function Swaps() {
      const [broke, setBroke] = useState(false)
      if (broke) throw new Error('broke')
      if (remade) return <Button title="Delete" onPress={() => void ran.push('delete')} />
      return (
        <Stack>
          <Button title="Break" onPress={() => setBroke(true)} />
          <Button title="Keep" onPress={() => void ran.push('keep')} />
        </Stack>
      )
    }
    const page = on.register(() => <Swaps />)
    const first = await on.mount(page)
    const old = [handlerOf(first.tree, 'Break'), handlerOf(first.tree, 'Keep')]
    await on.event(page, old[0] ?? 0, null, 1)
    await on.flush()
    remade = true
    const again = await on.context(page)
    expect(again.ack).toBe(1)
    expect(old).not.toContain(handlerOf(again.tree, 'Delete'))
    for (const id of old) expect(await on.event(page, id, null, 2)).toEqual({ $mount: 1, handled: false })
    expect(ran).toEqual([])
  })

  it('41. a renderer that rejects answers its error', async () => {
    const page = on.register(async () => {
      throw new Error('could not read')
    })
    await expect(page(CONTEXT, { mount: 'page:target#1', op: 'mount' })).rejects.toThrow('could not read')
  })

  it('42. an error in one mount leaves another of the same bundle alone', async () => {
    const page = on.register(() => <Breaks when={1} />)
    const one = await on.mount(page, 'page:target#1')
    const two = await on.mount(page, 'page:target#2')
    await on.event(page, handlerOf(one.tree, 'Add'), null, 1, 'page:target#1')
    await on.flush()
    await on.event(page, handlerOf(two.tree, 'Add'), null, 1, 'page:target#2')
    await on.flush()
    expect(on.pushes.map((push) => [push.mount, push.error ? 'error' : 'tree'])).toEqual([
      ['page:target#1', 'error'],
      ['page:target#2', 'error'],
    ])
    const three = await on.mount(on.register(() => <Text>fine</Text>, { id: 'other' }), 'page:other#1')
    expect(three.n).toBe(1)
  })

  // A tree is read back after it renders: extension code that runs there (a value's own toJSON, a getter) and
  // throws takes its mount down as a render that throws does, and the flush goes on for every other mount.
  it('43. a tree whose reading throws pushes { error } for its mount alone; the other mounts and the effects of that flush go on', async () => {
    const ran: string[] = []
    const unreadable = {
      toJSON: () => {
        throw new Error('no JSON')
      },
    }
    function Reads({ name, breaks }: { name: string; breaks: boolean }) {
      const [count, setCount] = useState(0)
      useEffect(() => void ran.push(`${name} ${count}`), [count])
      const hint = breaks && count > 0 ? { hint: unreadable } : {}
      return (
        <Stack {...hint}>
          <Text>{`count ${count}`}</Text>
          <Button title="Add" onPress={() => setCount((was) => was + 1)} />
        </Stack>
      )
    }
    const one = on.register(() => <Reads name="one" breaks />, { id: 'one' })
    const two = on.register(() => <Reads name="two" breaks={false} />, { id: 'two' })
    const first = await on.mount(one, 'page:one#1')
    const second = await on.mount(two, 'page:two#1')
    await on.flush()
    ran.length = 0
    await on.event(one, handlerOf(first.tree, 'Add'), null, 1, 'page:one#1')
    await on.event(two, handlerOf(second.tree, 'Add'), null, 1, 'page:two#1')
    await on.flush()
    expect(on.pushes.map((push) => [push.mount, push.error ? 'error' : 'tree'])).toEqual([
      ['page:one#1', 'error'],
      ['page:two#1', 'tree'],
    ])
    expect(on.pushes[0]?.error).toMatchObject({ message: 'no JSON' })
    expect(ran).toContain('two 1')
  })
})
