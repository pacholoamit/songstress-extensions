import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { Button, Stack, Text, useCallback, useMemo, useReducer, useRef, useState } from '../../ui'
import { CONTEXT, find, handlerOf, stage, type Stage } from './harness'

// Conformance cases 1 to 6 (design section 9): state.

let on: Stage
beforeEach(() => {
  on = stage()
})
afterEach(() => on.end())

function Counter({ step = 1 }: { step?: number }) {
  const [count, setCount] = useState(0)
  return (
    <Stack>
      <Text>{`Count ${count}`}</Text>
      <Button title="Add" onPress={() => setCount((was) => was + step)} />
    </Stack>
  )
}

const words = (tree: unknown) => find(tree, (node) => node.type === 'text')?.text

describe('state', () => {
  it('1. a press changes state and one new tree is posted; n goes 1, 2', async () => {
    const page = on.register(() => <Counter />)
    const first = await on.mount(page)
    expect(first.n).toBe(1)
    expect(words(first.tree)).toBe('Count 0')
    expect(await on.event(page, handlerOf(first.tree, 'Add'), null, 1)).toEqual({ $mount: 1, handled: true })
    await on.flush()
    expect(on.pushes).toHaveLength(1)
    expect(on.pushes[0]).toMatchObject({ mount: 'page:target#1', n: 2, ack: 1 })
    expect(words(on.pushes[0]?.tree)).toBe('Count 1')
  })

  it('2. three presses in one turn are one render, and its ack is 3', async () => {
    const page = on.register(() => <Counter />)
    const first = await on.mount(page)
    const add = handlerOf(first.tree, 'Add')
    await Promise.all([on.event(page, add, null, 1), on.event(page, add, null, 2), on.event(page, add, null, 3)])
    await on.flush()
    expect(on.pushes).toHaveLength(1)
    expect(on.pushes[0]).toMatchObject({ n: 2, ack: 3 })
    expect(words(on.pushes[0]?.tree)).toBe('Count 3')
  })

  it('3. useReducer, useMemo, useRef and useCallback keep what they should across renders', async () => {
    const seen = { memo: 0, refs: new Set<object>(), callbacks: new Set<unknown>() }
    function Kept() {
      const [state, change] = useReducer((was: number, by: number) => was + by, 0)
      const [other, setOther] = useState(0)
      const doubled = useMemo(() => {
        seen.memo += 1
        return state * 2
      }, [state])
      seen.refs.add(useRef({}))
      seen.callbacks.add(useCallback(() => state, [state]))
      return (
        <Stack>
          <Text>{`${doubled} ${other}`}</Text>
          <Button title="Change" onPress={() => change(1)} />
          <Button title="Other" onPress={() => setOther((was) => was + 1)} />
        </Stack>
      )
    }
    const page = on.register(() => <Kept />)
    const first = await on.mount(page)
    await on.event(page, handlerOf(first.tree, 'Other'), null, 1)
    await on.flush()
    expect(seen.memo).toBe(1)
    expect(seen.callbacks.size).toBe(1)
    await on.event(page, handlerOf(first.tree, 'Change'), null, 2)
    await on.flush()
    expect(words(on.pushes.at(-1)?.tree)).toBe('2 1')
    expect(seen.memo).toBe(2)
    expect(seen.callbacks.size).toBe(2)
    expect(seen.refs.size).toBe(1)
  })

  it('4. state set while rendering settles in the same render', async () => {
    function Settles() {
      const [ready, setReady] = useState(false)
      if (!ready) setReady(true)
      return <Text>{ready ? 'ready' : 'not yet'}</Text>
    }
    const first = await on.mount(on.register(() => <Settles />))
    expect(words(first.tree)).toBe('ready')
    expect(first.n).toBe(1)
  })

  it('5. two mounts of one component keep separate state', async () => {
    const page = on.register(() => <Counter />)
    const one = await on.mount(page, 'page:target#1')
    await on.mount(page, 'page:target#2')
    await on.event(page, handlerOf(one.tree, 'Add'), null, 1, 'page:target#1')
    await on.flush()
    expect(on.pushes.map((push) => [push.mount, words(push.tree)])).toEqual([['page:target#1', 'Count 1']])
  })

  it('6. state survives a context, and not an unmount then a mount', async () => {
    const page = on.register((context: { params: { step?: string } }) => <Counter step={Number(context.params.step ?? 1)} />)
    const first = await on.mount(page)
    await on.event(page, handlerOf(first.tree, 'Add'), null, 1)
    await on.flush()
    const again = await on.context(page, 'page:target#1', { ...CONTEXT, params: { step: '5' } })
    expect(words(again.tree)).toBe('Count 1')
    expect(again.n).toBe(3)
    await on.unmount(page)
    expect(words((await on.mount(page)).tree)).toBe('Count 0')
  })
})
