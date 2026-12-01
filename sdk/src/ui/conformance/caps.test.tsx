import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { Badge, Button, Canvas, List, ListItem, Stack, Text, UI_CAPS, useState, type UiNode } from '../../ui'
import { readScreen } from '../tree'
import { handlerOf, stage, type Stage } from './harness'

// Conformance cases 34 to 38 (design section 9): caps.

let on: Stage
beforeEach(() => {
  on = stage()
})
afterEach(() => on.end())

/** A page that grows by `grow` on each press, from `start`, and shrinks to
 * one more than `start` (a tree unlike the last one handed over). */
function Grows({ start, grow, make }: { start: number; grow: number; make: (count: number) => UiNode }) {
  const [count, setCount] = useState(start)
  return (
    <Stack>
      <Button title="Grow" onPress={() => setCount((was) => was + grow)} />
      <Button title="Shrink" onPress={() => setCount(start + 1)} />
      {make(count)}
    </Stack>
  )
}

const texts = (count: number) => Array.from({ length: count }, (_, at) => <Stack key={at}><Text>{`row ${at}`}</Text></Stack>)
const nested = (levels: number): UiNode => (levels === 0 ? <Text>deep</Text> : <Stack>{nested(levels - 1)}</Stack>)
const functions = (count: number) => Array.from({ length: count }, (_, at) => <Button key={at} title={`b${at}`} onPress={() => undefined} />)
const long = (count: number) => <Text>{'x'.repeat(count)}</Text>

describe('caps', () => {
  it.each([
    ['nodes', 10, 2000, texts],
    ['depth', 2, 30, nested],
    ['handlers', 10, 400, functions],
    ['bytes', 10, UI_CAPS.bytes, long],
  ] as const)('34 and 35. a re-render over %s posts nothing, says so once, keeps state, and the next that fits is posted', async (cap, start, grow, make) => {
    const page = on.register(() => <Grows start={start} grow={grow} make={make} />)
    const first = await on.mount(page)
    await on.event(page, handlerOf(first.tree, 'Grow'), null, 1)
    await on.flush()
    await on.event(page, handlerOf(first.tree, 'Grow'), null, 2)
    await on.flush()
    expect(on.pushes.filter((push) => push.tree !== undefined)).toEqual([])
    expect(on.said.filter((line) => line.startsWith('warn') && line.includes('the last one stays'))).toHaveLength(1)
    await on.event(page, handlerOf(first.tree, 'Shrink'), null, 3)
    await on.flush()
    expect(on.pushes.at(-1)).toMatchObject({ n: 2, ack: 3 })
    void cap
  })

  // The reader counts a row's badge as part of its row (read.ts): so does the runtime, which never refuses a tree
  // every app would draw. 760 rows are 765 nodes with their lists; their badges would make them 1525.
  it('36, again: a row’s badge is part of its row, as every reader counts it', async () => {
    const lists = Array.from({ length: 4 }, (_, list) => (
      <List key={list}>{Array.from({ length: 190 }, (_, at) => <ListItem key={at} id={`r${list}-${at}`} title={`Row ${at}`} badge={<Badge text="New" />} />)}</List>
    ))
    const answer = await on.mount(on.register(() => <Stack>{lists}</Stack>))
    expect(answer.error).toBeUndefined()
    expect(readScreen(answer.tree)).toMatchObject({ ok: true })
  })

  // Only the badge is part of its row: what stands inside it counts, as anything else the runtime sends.
  it('36, again: what stands inside a badge counts all the same', async () => {
    const answer = await on.mount(on.register(() => <List><ListItem id="r" title="Row" badge={<Stack>{texts(2000)}</Stack>} /></List>))
    expect(answer.error?.message).toBe(`the tree has more than ${UI_CAPS.nodes} nodes`)
  })

  it('36. a first render over a cap answers an error', async () => {
    const answer = await on.mount(on.register(() => <Stack>{texts(2000)}</Stack>))
    expect(answer).toEqual({ $mount: 1, error: { message: `the tree has more than ${UI_CAPS.nodes} nodes`, stack: expect.any(String) } })
  })

  it('37. a third canvas in one tree is over the canvases', async () => {
    const canvas = (at: number) => <Canvas key={at} height={40} description={`canvas ${at}`} draw={() => undefined} />
    const answer = await on.mount(on.register(() => <Stack>{[canvas(1), canvas(2), canvas(3)]}</Stack>))
    expect(answer).toEqual({ $mount: 1, error: { message: `the tree has more than ${UI_CAPS.canvases} canvases`, stack: expect.any(String) } })
  })

  it('38. a seventeenth mount is refused', async () => {
    const page = on.register(() => <Text>one of many</Text>)
    for (let at = 1; at <= 16; at++) expect((await on.mount(page, `page:target#${at}`)).n).toBe(1)
    expect(await on.mount(page, 'page:target#17')).toEqual({ $mount: 1, error: { message: expect.stringContaining('at most 16 mounts') } })
  })
})
