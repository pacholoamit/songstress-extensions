import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { Button, List, ListItem, Stack, Switch, Text, UI_CAPS, useState } from '../../ui'
import { find, handlerOf, stage, type Stage } from './harness'

// Conformance cases 13 to 16 (design section 9): keys.

let on: Stage
beforeEach(() => {
  on = stage()
})
afterEach(() => on.end())

function Item({ name }: { name: string }) {
  const [on, setOn] = useState(false)
  return <Switch label={name} value={on} onChange={(value) => setOn(value)} />
}

/** The switches of a tree: each label, value and handler id. */
const switches = (tree: unknown): [string, boolean, number][] => {
  const found: [string, boolean, number][] = []
  find(tree, (node) => {
    if (node.type === 'switch') found.push([node.label as string, node.value as boolean, (node.onChange as { $handler: number }).$handler])
    return false
  })
  return found
}

function Items({ keyed }: { keyed: boolean }) {
  const [order, setOrder] = useState(['a', 'b', 'c'])
  return (
    <Stack>
      {order.map((name) => (keyed ? <Item key={name} name={name} /> : <Item name={name} />))}
      <Button title="Reverse" onPress={() => setOrder((was) => [...was].reverse())} />
      <Button title="Drop b" onPress={() => setOrder((was) => was.filter((name) => name !== 'b'))} />
    </Stack>
  )
}

describe('keys', () => {
  it('13. reordering keyed items keeps each one’s state and its handler id', async () => {
    const page = on.register(() => <Items keyed />)
    const first = await on.mount(page)
    const before = switches(first.tree)
    await on.event(page, handlerOf(first.tree, 'a', 'onChange'), true, 1)
    await on.event(page, handlerOf(first.tree, 'Reverse'), null, 2)
    await on.flush()
    const after = switches(on.pushes.at(-1)?.tree)
    expect(after.map(([name, value]) => [name, value])).toEqual([['c', false], ['b', false], ['a', true]])
    expect(after.map(([name, , id]) => [name, id]).sort()).toEqual(before.map(([name, , id]) => [name, id]).sort())
  })

  it('14. without keys, state follows the place', async () => {
    const page = on.register(() => <Items keyed={false} />)
    const first = await on.mount(page)
    await on.event(page, handlerOf(first.tree, 'a', 'onChange'), true, 1)
    await on.event(page, handlerOf(first.tree, 'Reverse'), null, 2)
    await on.flush()
    expect(switches(on.pushes.at(-1)?.tree).map(([name, value]) => [name, value])).toEqual([['c', true], ['b', false], ['a', false]])
  })

  it('15. the wire key is the JSX key, as text, cut at 64 characters', async () => {
    const long = 'k'.repeat(80)
    const first = await on.mount(on.register(() => <Stack><Text key={7}>seven</Text><Text key={long}>long</Text></Stack>))
    const keys: unknown[] = []
    find(first.tree, (node) => {
      if (node.type === 'text') keys.push(node.key)
      return false
    })
    expect(keys).toEqual(['7', 'k'.repeat(64)])
  })

  it('16. removing the middle of three keyed items keeps the outer two’s ids', async () => {
    const page = on.register(() => <Items keyed />)
    const first = await on.mount(page)
    const before = new Map(switches(first.tree).map(([name, , id]) => [name, id]))
    await on.event(page, handlerOf(first.tree, 'Drop b'), null, 1)
    await on.flush()
    expect(switches(on.pushes.at(-1)?.tree).map(([name, , id]) => [name, id])).toEqual([
      ['a', before.get('a')],
      ['c', before.get('c')],
    ])
  })

  // Rows with ids but no keys: when A leaves, Preact hands A's node to B.
  function Rows({ ran }: { ran: string[] }) {
    const [rows, setRows] = useState(['A', 'B', 'C'])
    const [huge, setHuge] = useState(false)
    return (
      <Stack>
        <List>{rows.map((row) => <ListItem id={row} title={row} onPress={() => void ran.push(row)} />)}</List>
        <Button title="Drop A" onPress={() => setRows((was) => was.slice(1))} />
        <Button title="Drop A, over the caps" onPress={() => {
          setRows((was) => was.slice(1))
          setHuge(true)
        }} />
        {huge ? <Text>{'x'.repeat(UI_CAPS.bytes)}</Text> : null}
      </Stack>
    )
  }

  it('16a. without keys, a row that leaves takes its ids along: a late tap on it runs no neighbour’s function', async () => {
    const ran: string[] = []
    const page = on.register(() => <Rows ran={ran} />)
    const first = await on.mount(page)
    const idOfA = handlerOf(first.tree, 'A')
    await on.event(page, handlerOf(first.tree, 'Drop A'), null, 1)
    await on.flush()
    expect(await on.event(page, idOfA)).toMatchObject({ handled: false })
    expect(await on.event(page, handlerOf(on.pushes.at(-1)?.tree, 'B'))).toMatchObject({ handled: true })
    expect(ran).toEqual(['B'])
  })

  it('16b. while the last tree stays (the new one is over the caps), its ids of rows that moved run nothing', async () => {
    const ran: string[] = []
    const page = on.register(() => <Rows ran={ran} />)
    const first = await on.mount(page)
    await on.event(page, handlerOf(first.tree, 'Drop A, over the caps'), null, 1)
    await on.flush()
    expect(on.pushes.some((push) => push.tree !== undefined)).toBe(false)
    expect(await on.event(page, handlerOf(first.tree, 'A'))).toMatchObject({ handled: false })
    expect(await on.event(page, handlerOf(first.tree, 'B'))).toMatchObject({ handled: false })
    expect(ran).toEqual([])
  })
})
