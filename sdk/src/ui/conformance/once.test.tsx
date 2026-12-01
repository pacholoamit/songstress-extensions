import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { SongstressError } from '../../api/common'
import { Button, Canvas, Skeleton, Stack, Text, useAsync, useEffect, usePlayer, useSetting, useState, useStored } from '../../ui'
import { CONTEXT, stage, type Stage } from './harness'

// Conformance cases 47 to 52 (design section 9): one pass, the server's
// render and a client's answer to an ask with no session.

let on: Stage
beforeEach(() => {
  on = stage()
})
afterEach(() => on.end())

describe('one pass', () => {
  it('47. first values, no effect ever runs, and the tree is right', async () => {
    let ran = 0
    function First() {
      const [count] = useState(3)
      useEffect(() => void (ran += 1))
      return <Text>{`count ${count}`}</Text>
    }
    const page = on.register(() => <First />, { side: 'server' })
    expect(await page(CONTEXT)).toEqual({ type: 'detail', children: [{ type: 'text', text: 'count 3' }] })
    await on.flush()
    expect(ran).toBe(0)
  })

  it('48. a function handler is refused on the server and left out, said once, on a client', async () => {
    const tree = () => (
      <Stack>
        <Button title="Run" onPress={() => undefined} />
        <Button title="Say" onPress={{ type: 'toast', message: 'Hi' }} />
      </Stack>
    )
    const server = on.register(tree, { side: 'server' })
    const refused = await server(CONTEXT).catch((error: unknown) => error)
    expect(refused).toBeInstanceOf(SongstressError)
    expect((refused as SongstressError).code).toBe('not-available')
    const client = on.register(tree, { side: 'client', id: 'client' })
    expect(await client(CONTEXT)).toEqual({
      type: 'detail',
      children: [{ type: 'stack', children: [{ type: 'button', title: 'Run' }, { type: 'button', title: 'Say', action: { type: 'toast', message: 'Hi' } }] }],
    })
    await client(CONTEXT)
    expect(on.said.filter((line) => line.includes('this answer leaves it out'))).toHaveLength(1)
  })

  it('49. a canvas in one pass is refused as a function is: on the server, and left out by a client’s reader', async () => {
    const tree = () => <Canvas height={40} description="Pixels" draw={() => undefined} />
    await expect(on.register(tree, { side: 'server', id: 'pixels' })(CONTEXT)).rejects.toThrow(/a function runs only in client code/)
    expect(await on.register(tree, { id: 'pixels-client' })(CONTEXT)).toEqual({ type: 'detail', children: [{ type: 'canvas', height: 40, description: 'Pixels' }] })
  })

  it('50. usePlayer, useSetting and useStored hold their first values', async () => {
    function Firsts() {
      const player = usePlayer()
      const name = useSetting('name')
      const [count, , loading] = useStored('count', 7)
      return <Text>{`${String(player)} ${String(name)} ${count} ${loading}`}</Text>
    }
    expect(await on.register(() => <Firsts />, { side: 'server' })(CONTEXT)).toEqual({ type: 'detail', children: [{ type: 'text', text: 'undefined undefined 7 true' }] })
  })

  it('50. useAsync holds its first value: loading', async () => {
    function Loads() {
      const data = useAsync(() => Promise.resolve('loaded'), [])
      return data.loading ? <Skeleton /> : <Text>{String(data.data)}</Text>
    }
    expect(await on.register(() => <Loads />, { side: 'server' })(CONTEXT)).toEqual({ type: 'detail', children: [{ type: 'skeleton' }] })
  })

  it('51. what an async renderer awaited reaches the tree', async () => {
    const page = on.register(
      async () => {
        const plays = await Promise.resolve(12)
        return <Text>{`${plays} plays`}</Text>
      },
      { side: 'server' },
    )
    expect(await page(CONTEXT)).toEqual({ type: 'detail', children: [{ type: 'text', text: '12 plays' }] })
  })

  it('52. an invoke with one argument is one pass; with a session it mounts', async () => {
    const page = on.register(() => <Text>both</Text>)
    expect(await page(CONTEXT)).toEqual({ type: 'detail', children: [{ type: 'text', text: 'both' }] })
    expect(await on.mount(page)).toEqual({ $mount: 1, n: 1, ack: 0, tree: { type: 'detail', children: [{ type: 'text', text: 'both' }] } })
  })
})
