import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { Button, Stack, Text, useAsync, useState } from '../../ui'
import { find, handlerOf, settled, stage, type Stage } from './harness'

// Conformance case 53 (design section 9): useAsync, on a mount. Cases 54 to
// 56 (usePlayer, useSetting, useStored) come with the mock host (U5).

let on: Stage
beforeEach(() => {
  on = stage()
})
afterEach(() => on.end())

const words = (tree: unknown) => find(tree, (node) => node.type === 'text')?.text
const last = (on: Stage) => words(on.pushes.filter((push) => push.tree !== undefined).at(-1)?.tree)

/** A load the test answers by hand, by what it was asked. */
function loads() {
  const asked: { which: string; answer: (value: string) => void; fail: (error: Error) => void }[] = []
  const load = (which: string) => new Promise<string>((answer, fail) => asked.push({ which, answer, fail }))
  return { asked, load }
}

// The guard rests on an option of Preact's own its types do not hold (runtime/preact.d.ts): the day a Preact
// calls it by another name, this fails, and a hook outside a component would fail on Preact's own words.
describe('a hook outside a component', () => {
  it('is refused, saying why', () => {
    expect(() => useState(0)).toThrow(/^A hook of songstress\/ui ran outside a component this copy of songstress\/ui renders/)
  })
})

describe('useAsync', () => {
  it('53. loading, then the data; an error; reload; an answer for old deps ignored; nothing set after an unmount', async () => {
    const { asked, load } = loads()
    function Shows() {
      const [which, setWhich] = useState('a')
      const data = useAsync(() => load(which), [which])
      return (
        <Stack>
          <Text>{data.loading ? 'loading' : data.error ? `failed: ${(data.error as Error).message}` : `data ${data.data}`}</Text>
          <Button title="B" onPress={() => setWhich('b')} />
          <Button title="Reload" onPress={() => data.reload()} />
        </Stack>
      )
    }
    const page = on.register(() => <Shows />)
    const first = await on.mount(page)
    expect(words(first.tree)).toBe('loading')
    await on.flush()
    asked[0]?.answer('one')
    await settled()
    await on.flush()
    expect(last(on)).toBe('data one')

    await on.event(page, handlerOf(first.tree, 'B'), null, 1)
    await on.flush()
    await on.flush()
    expect(asked.map((each) => each.which)).toEqual(['a', 'b'])
    asked[1]?.fail(new Error('no network'))
    await settled()
    await on.flush()
    expect(last(on)).toBe('failed: no network')

    await on.event(page, handlerOf(first.tree, 'Reload'), null, 2)
    await on.flush()
    await on.flush()
    expect(asked).toHaveLength(3)
    asked[2]?.answer('again')
    await settled()
    await on.flush()
    expect(last(on)).toBe('data again')

    await on.event(page, handlerOf(first.tree, 'Reload'), null, 3)
    await on.flush()
    await on.flush()
    const pushed = on.pushes.length
    await on.unmount(page)
    asked[3]?.answer('too late')
    await settled()
    await on.flush()
    expect(on.pushes.length).toBe(pushed)
  })

  it('53. new deps start afresh: what the old ones answered is not shown as theirs', async () => {
    const { asked, load } = loads()
    function Shows() {
      const [which, setWhich] = useState('a')
      const data = useAsync(() => load(which), [which])
      return (
        <Stack>
          <Text>{`${data.loading ? 'loading' : 'ready'} ${data.data ?? 'none'}`}</Text>
          <Button title="B" onPress={() => setWhich('b')} />
        </Stack>
      )
    }
    const page = on.register(() => <Shows />)
    const first = await on.mount(page)
    await on.flush()
    asked[0]?.answer('a-data')
    await settled()
    await on.flush()
    expect(last(on)).toBe('ready a-data')
    await on.event(page, handlerOf(first.tree, 'B'), null, 1)
    await on.flush()
    await on.flush()
    expect(last(on)).toBe('loading none')
  })

  it('53. an answer for deps that have since changed is ignored', async () => {
    const { asked, load } = loads()
    function Shows() {
      const [which, setWhich] = useState('a')
      const data = useAsync(() => load(which), [which])
      return (
        <Stack>
          <Text>{data.loading ? 'loading' : `data ${data.data}`}</Text>
          <Button title="B" onPress={() => setWhich('b')} />
        </Stack>
      )
    }
    const page = on.register(() => <Shows />)
    const first = await on.mount(page)
    await on.flush()
    await on.event(page, handlerOf(first.tree, 'B'), null, 1)
    await on.flush()
    await on.flush()
    asked[0]?.answer('old')
    asked[1]?.answer('new')
    await settled()
    await on.flush()
    expect(last(on)).toBe('data new')
    expect(on.pushes.some((push) => words(push.tree) === 'data old')).toBe(false)
  })
})
