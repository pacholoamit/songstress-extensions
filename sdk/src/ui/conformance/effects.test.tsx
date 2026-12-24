import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Button, Stack, Text, useEffect, useState } from '../../ui'
import { find, handlerOf, settled, stage, type Stage } from './harness'

// Conformance cases 7 to 12 (design section 9): effects.

let on: Stage
beforeEach(() => {
  on = stage()
})
afterEach(() => on.end())

const words = (tree: unknown) => find(tree, (node) => node.type === 'text')?.text

describe('effects', () => {
  it('7. an effect runs after its tree was handed over, never before', async () => {
    const order: string[] = []
    function Effect() {
      useEffect(() => void order.push('effect'), [])
      return <Text>here</Text>
    }
    const page = on.register(() => <Effect />)
    await on.mount(page)
    order.push('answered')
    await on.flush()
    expect(order).toEqual(['answered', 'effect'])
  })

  it('8. a change that leaves the deps alone runs nothing; a changed dep cleans up, then runs again', async () => {
    const log: string[] = []
    function Watch() {
      const [dep, setDep] = useState(0)
      const [other, setOther] = useState(0)
      useEffect(() => {
        log.push(`run ${dep}`)
        return () => void log.push(`clean ${dep}`)
      }, [dep])
      return (
        <Stack>
          <Text>{`${dep} ${other}`}</Text>
          <Button title="Dep" onPress={() => setDep((was) => was + 1)} />
          <Button title="Other" onPress={() => setOther((was) => was + 1)} />
        </Stack>
      )
    }
    const page = on.register(() => <Watch />)
    const first = await on.mount(page)
    await on.flush()
    await on.event(page, handlerOf(first.tree, 'Other'), null, 1)
    await on.flush()
    expect(log).toEqual(['run 0'])
    await on.event(page, handlerOf(first.tree, 'Dep'), null, 2)
    await on.flush()
    expect(log).toEqual(['run 0', 'clean 0', 'run 1'])
  })

  it('9. an unmount runs every clean-up before it answers', async () => {
    const log: string[] = []
    function Two() {
      useEffect(() => () => void log.push('one'), [])
      useEffect(() => () => void log.push('two'), [])
      return <Text>two</Text>
    }
    const page = on.register(() => <Two />)
    await on.mount(page)
    await on.flush()
    await on.unmount(page)
    expect(log).toEqual(['one', 'two'])
  })

  it('10. a component a re-render removes has its clean-up run in that flush', async () => {
    const log: string[] = []
    function Inner() {
      useEffect(() => () => void log.push('gone'), [])
      return <Text>inner</Text>
    }
    function Outer() {
      const [shown, setShown] = useState(true)
      return (
        <Stack>
          {shown && <Inner />}
          <Button title="Hide" onPress={() => setShown(false)} />
        </Stack>
      )
    }
    const page = on.register(() => <Outer />)
    const first = await on.mount(page)
    await on.flush()
    await on.event(page, handlerOf(first.tree, 'Hide'), null, 1)
    await on.flush()
    expect(log).toEqual(['gone'])
  })

  it('11. a timer an effect starts and its clean-up clears does not fire after the unmount', async () => {
    vi.useFakeTimers()
    try {
      let fired = 0
      function Ticks() {
        useEffect(() => {
          const timer = setInterval(() => void (fired += 1), 100)
          return () => clearInterval(timer)
        }, [])
        return <Text>ticks</Text>
      }
      const page = on.register(() => <Ticks />)
      await on.mount(page)
      await vi.advanceTimersByTimeAsync(250)
      const before = fired
      expect(before).toBeGreaterThan(0)
      await on.unmount(page)
      await vi.advanceTimersByTimeAsync(1000)
      expect(fired).toBe(before)
    } finally {
      vi.useRealTimers()
    }
  })

  it('12. an effect that sets state causes exactly one more render', async () => {
    function Loads() {
      const [ready, setReady] = useState(false)
      useEffect(() => setReady(true), [])
      return <Text>{ready ? 'ready' : 'loading'}</Text>
    }
    const page = on.register(() => <Loads />)
    const first = await on.mount(page)
    expect(words(first.tree)).toBe('loading')
    await on.flush()
    await on.flush()
    await settled()
    expect(on.pushes.map((push) => [push.n, words(push.tree)])).toEqual([[2, 'ready']])
  })
})
