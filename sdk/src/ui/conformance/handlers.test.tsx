import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  Button,
  Checkbox,
  Collapsible,
  confirmed,
  DatePicker,
  List,
  ListItem,
  Menu,
  MenuOption,
  SearchField,
  Segmented,
  Select,
  Slider,
  Stack,
  Switch,
  Tab,
  Table,
  Tabs,
  Text,
  TextInput,
  Tree,
  TreeItem,
  useState,
} from '../../ui'
import { find, handlerOf, settled, stage, type Stage } from './harness'

// Conformance cases 17 to 25 (design section 9): handlers.

let on: Stage
beforeEach(() => {
  on = stage()
})
afterEach(() => on.end())

describe('handlers', () => {
  it('17. a function is { $handler: n }; an action is written as it is', async () => {
    const first = await on.mount(on.register(() => <Stack><Button title="Run" onPress={() => undefined} /><Button title="Say" onPress={{ type: 'toast', message: 'Hi' }} /></Stack>))
    expect(find(first.tree, (node) => node.title === 'Run')?.action).toEqual({ $handler: expect.any(Number) })
    expect(find(first.tree, (node) => node.title === 'Say')?.action).toEqual({ type: 'toast', message: 'Hi' })
  })

  it('18. a control answers the same id across renders, and an event runs its newest function', async () => {
    const ran: number[] = []
    function Bumps() {
      const [count, setCount] = useState(0)
      return (
        <Stack>
          <Text>{String(count)}</Text>
          <Button title="Bump" onPress={() => {
            ran.push(count)
            setCount(count + 1)
          }} />
        </Stack>
      )
    }
    const page = on.register(() => <Bumps />)
    const first = await on.mount(page)
    const id = handlerOf(first.tree, 'Bump')
    await on.event(page, id, null, 1)
    await on.flush()
    await on.event(page, id, null, 2)
    await on.flush()
    expect(handlerOf(on.pushes.at(-1)?.tree, 'Bump')).toBe(id)
    expect(ran).toEqual([0, 1])
  })

  it('19. an id whose control is gone is not handled; an event for a mount the bundle does not hold is gone', async () => {
    function Once() {
      const [shown, setShown] = useState(true)
      return <Stack>{shown && <Button title="Once" onPress={() => setShown(false)} />}<Text>here</Text></Stack>
    }
    const page = on.register(() => <Once />)
    const first = await on.mount(page)
    const id = handlerOf(first.tree, 'Once')
    expect(await on.event(page, id, null, 1)).toMatchObject({ handled: true })
    await on.flush()
    expect(await on.event(page, id, null, 2)).toEqual({ $mount: 1, handled: false })
    expect(await on.event(page, id, null, 3, 'page:target#9')).toEqual({ $mount: 1, gone: true })
  })

  it('20. each handler’s payload arrives as it was sent', async () => {
    const told: unknown[] = []
    const tell = (payload: unknown) => void told.push(payload)
    const page = on.register(() => (
        <Stack>
          <Button title="Press" onPress={() => tell('pressed')} />
          <Switch label="Switch" value={false} onChange={tell} />
          <Checkbox label="Checkbox" value={false} onChange={tell} />
          <Collapsible title="Collapsible" onChange={tell}><Text>in</Text></Collapsible>
          <Slider label="Slider" value={1} minimum={0} maximum={10} onChange={tell} />
          <Select label="Select" options={[{ value: 'a', title: 'A' }]} onChange={tell} />
          <Segmented label="Segmented" value="a" options={[{ value: 'a', title: 'A' }, { value: 'b', title: 'B' }]} onChange={tell} />
          <TextInput label="TextInput" value="" onChange={tell} onSubmit={tell} />
          <SearchField label="SearchField" value="" onChange={tell} />
          <DatePicker label="DatePicker" onChange={tell} />
          <Tabs onSelect={tell}><Tab id="a" title="A"><Text>a</Text></Tab><Tab id="b" title="B"><Text>b</Text></Tab></Tabs>
          <Tree onExpand={tell}><TreeItem id="n" title="Node" expandable /></Tree>
        </Stack>
      ))
    const first = await on.mount(page)
    const sends: [string, string, unknown][] = [
      ['Switch', 'onChange', true],
      ['Checkbox', 'onChange', false],
      ['Collapsible', 'onChange', true],
      ['Slider', 'onChange', 7],
      ['Select', 'onChange', 'a'],
      ['Segmented', 'onChange', 'b'],
      ['TextInput', 'onChange', 'typed'],
      ['TextInput', 'onSubmit', 'sent'],
      ['SearchField', 'onChange', 'blue'],
      ['DatePicker', 'onChange', '2026-11-27'],
    ]
    let seq = 0
    await on.event(page, handlerOf(first.tree, 'Press'), null, ++seq)
    for (const [name, prop, payload] of sends) await on.event(page, handlerOf(first.tree, name, prop), payload, ++seq)
    const tabs = find(first.tree, (node) => node.type === 'tabs') as { onSelect: { $handler: number } }
    const tree = find(first.tree, (node) => node.type === 'tree') as { onExpand: { $handler: number } }
    await on.event(page, tabs.onSelect.$handler, 'b', ++seq)
    await on.event(page, tree.onExpand.$handler, { id: 'n', open: true }, ++seq)
    expect(told).toEqual(['pressed', ...sends.map(([, , payload]) => payload), 'b', { id: 'n', open: true }])
  })

  it('21. a function that answers an action hands it back; one that answers a promise is awaited', async () => {
    const page = on.register(() => (
      <Stack>
        <Button title="Now" onPress={() => ({ type: 'toast', message: 'Now' })} />
        <Button title="Later" onPress={async () => {
          await settled()
          return { type: 'navigate', to: { page: 'later' } }
        }} />
      </Stack>
    ))
    const first = await on.mount(page)
    expect(await on.event(page, handlerOf(first.tree, 'Now'))).toEqual({ $mount: 1, handled: true, action: { type: 'toast', message: 'Now' } })
    expect(await on.event(page, handlerOf(first.tree, 'Later'))).toEqual({ $mount: 1, handled: true, action: { type: 'navigate', to: { page: 'later' } } })
  })

  it('22. a function that throws, and one that rejects, are logged; the mount lives; the answer is handled', async () => {
    const page = on.register(() => (
      <Stack>
        <Button title="Throws" onPress={() => {
          throw new Error('thrown')
        }} />
        <Button title="Rejects" onPress={() => Promise.reject(new Error('rejected'))} />
        <Text>alive</Text>
      </Stack>
    ))
    const first = await on.mount(page)
    expect(await on.event(page, handlerOf(first.tree, 'Throws'))).toEqual({ $mount: 1, handled: true })
    expect(await on.event(page, handlerOf(first.tree, 'Rejects'))).toEqual({ $mount: 1, handled: true })
    expect(on.said.filter((line) => line.startsWith('error')).join('\n')).toMatch(/thrown[\s\S]*rejected/)
    expect(await on.event(page, handlerOf(first.tree, 'Throws'))).toMatchObject({ handled: true })
  })

  it('23. confirmed(question, fn) is a confirm whose action is a handler of its own', async () => {
    const page = on.register(() => <Button title="Forget" onPress={confirmed({ title: 'Sure?', destructive: true }, () => ({ type: 'toast', message: 'Gone' }))} />)
    const first = await on.mount(page)
    const action = find(first.tree, (node) => node.title === 'Forget')?.action as { type: string; title: string; destructive: boolean; action: { $handler: number } }
    expect(action).toEqual({ type: 'confirm', title: 'Sure?', destructive: true, action: { $handler: expect.any(Number) } })
    expect(await on.event(page, action.action.$handler)).toMatchObject({ handled: true, action: { type: 'toast', message: 'Gone' } })
  })

  it('24. a menu entry’s, a row menu’s and a tab’s functions have ids of their own; a sorted table keeps its rows’ ids', async () => {
    function Sorts() {
      const [rows, setRows] = useState(['a', 'b', 'c'])
      return (
        <Stack>
          <Menu title="Menu"><MenuOption title="One" onSelect={() => undefined} /><MenuOption title="Two" onSelect={() => undefined} /></Menu>
          <List><ListItem id="r" title="Row" menu={<MenuOption title="Three" onSelect={() => undefined} />} /></List>
          <Table columns={[{ id: 'name', title: 'Name' }]} rows={rows.map((id) => ({ id, cells: [id], onPress: () => undefined }))} />
          <Button title="Sort" onPress={() => setRows((was) => [...was].reverse())} />
        </Stack>
      )
    }
    const page = on.register(() => <Sorts />)
    const first = await on.mount(page)
    const ids = ['One', 'Two', 'Three'].map((name) => handlerOf(first.tree, name))
    expect(new Set(ids).size).toBe(3)
    const rowIds = (tree: unknown) => {
      const rows = (find(tree, (node) => node.type === 'table')?.rows ?? []) as { id: string; action: { $handler: number } }[]
      return Object.fromEntries(rows.map((row) => [row.id, row.action.$handler]))
    }
    const before = rowIds(first.tree)
    await on.event(page, handlerOf(first.tree, 'Sort'), null, 1)
    await on.flush()
    expect(rowIds(on.pushes.at(-1)?.tree)).toEqual(before)
  })

  it('24. a row whose id holds a dot, or any other character, keeps a handler that runs', async () => {
    const ran: string[] = []
    const ids = ['song.mp3', 'a/b#c', '#x']
    const page = on.register(() => <Table columns={[{ id: 'name', title: 'Name' }]} rows={ids.map((id) => ({ id, cells: [id], onPress: () => void ran.push(id) }))} />)
    const first = await on.mount(page)
    const rows = (find(first.tree, (node) => node.type === 'table')?.rows ?? []) as { action: { $handler: number } }[]
    for (const row of rows) expect(await on.event(page, row.action.$handler)).toMatchObject({ handled: true })
    expect(ran).toEqual(ids)
  })

  it('25. an event whose handler left the tree as it was is followed by an ack alone, with no new n', async () => {
    const page = on.register(() => <Button title="Nothing" onPress={() => undefined} />)
    const first = await on.mount(page)
    await on.event(page, handlerOf(first.tree, 'Nothing'), null, 4)
    await on.flush()
    expect(on.pushes).toEqual([{ $mount: 1, mount: 'page:target#1', ack: 4 }])
  })

  it('25a. an async handler is acknowledged when it has settled, with the tree it set; a stale id at once', async () => {
    let release = (): void => undefined
    const saved = new Promise<void>((done) => {
      release = done
    })
    function Name() {
      const [name, setName] = useState('')
      return <TextInput label="Name" value={name} onChange={async (text) => {
        await saved
        setName(text)
      }} />
    }
    const page = on.register(() => <Name />)
    const first = await on.mount(page)
    const id = handlerOf(first.tree, 'Name', 'onChange')
    const answer = on.event(page, id, 'a', 1)
    await on.flush()
    expect(on.pushes).toEqual([])
    release()
    expect(await answer).toMatchObject({ handled: true })
    await on.flush()
    expect(on.pushes).toEqual([{ $mount: 1, mount: 'page:target#1', n: 2, ack: 1, tree: expect.anything() }])
    expect(find(on.pushes[0]?.tree, (node) => node.label === 'Name')?.value).toBe('a')
    expect(await on.event(page, 999, null, 2)).toMatchObject({ handled: false })
    await on.flush()
    expect(on.pushes.at(-1)).toEqual({ $mount: 1, mount: 'page:target#1', ack: 2 })
  })
})
