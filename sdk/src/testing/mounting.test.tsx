import { afterEach, describe, expect, it, vi } from 'vitest'
import { songstress as client } from '../client'
import { songstress as server } from '../server'
import {
  Button,
  Canvas,
  confirmed,
  SearchField,
  Section,
  Stack,
  Switch,
  Tab,
  Tabs,
  Text,
  TextInput,
  Tree,
  TreeItem,
  UI_CAPS,
  useEffect,
  useState,
} from '../ui'
import { createMockHost, mount, type MockHost } from '../testing'

// songstress/testing's mount (design section 8): a component held as an app
// holds a mounted page, and a test using it by the names in its tree.

let host: MockHost | undefined
afterEach(() => {
  host?.remove()
  host = undefined
})

function Counter() {
  const [count, setCount] = useState(0)
  return (
    <Stack>
      <Text>{`Pressed ${count} times`}</Text>
      <Button title="Add" onPress={() => setCount((was) => was + 1)} />
      <Button title="Done" onPress={() => ({ type: 'toast', message: `${count} in all` })} />
    </Stack>
  )
}

const words = (tree: unknown): string | undefined => {
  const read = tree as { ok?: boolean; tree?: { children?: { children?: { type: string; text?: string }[] }[] } }
  return read.tree?.children?.[0]?.children?.find((node) => node.type === 'text')?.text
}

describe('mount', () => {
  it('mounts a component, presses what its tree names, and answers what the press did', async () => {
    const page = await mount(<Counter />)
    expect(words(page.tree)).toBe('Pressed 0 times')
    expect(await page.press('Add')).toBeUndefined()
    expect(words(page.tree)).toBe('Pressed 1 times')
    expect(await page.press('Done')).toEqual({ type: 'toast', message: '1 in all' })
    expect(page.renders).toBe(2)
    await page.unmount()
  })

  it('mounts what an entry registered, on the mock host', async () => {
    host = createMockHost({ side: 'client', manifest: { contributes: { pages: [{ id: 'counter', title: 'Counter', render: 'client' }] } } })
    client.ui.pages.register('counter', () => <Counter />)
    const page = await host.mount('page', 'counter')
    await page.press('Add')
    expect(words(page.tree)).toBe('Pressed 1 times')
    await page.unmount()
  })

  it('renders a server’s target in one pass: an action comes back with the value joined in, a function is refused', async () => {
    host = createMockHost({ side: 'server' })
    server.ui.pages.register('options', () => (
      <Section title="Options">
        <Switch label="Loud" value={false} onChange={{ type: 'invoke', command: 'set', input: { key: 'loud' } }} />
      </Section>
    ))
    server.ui.pages.register('wrong', () => <Button title="Run" onPress={() => undefined} />)
    const page = await host.mount('page', 'options')
    expect(await page.change('Loud', true)).toEqual({ type: 'invoke', command: 'set', input: { key: 'loud', value: true } })
    const wrong = await host.mount('page', 'wrong')
    expect(wrong.error?.message).toMatch(/a function runs only in client code/)
  })

  it('names a part by its key, its id, its label or its title; several, or none, is an error that says what the tree holds', async () => {
    const page = await mount(
      <Stack>
        <Button key="first" title="Same" onPress={{ type: 'refresh' }} />
        <Button title="Same" onPress={{ type: 'toast', message: 'second' }} />
      </Stack>,
    )
    expect(await page.press('first')).toEqual({ type: 'refresh' })
    await expect(page.press('Same')).rejects.toThrow(/is the title of 2 parts/)
    await expect(page.press('Missing')).rejects.toThrow(/It holds: button "first", button "Same"/)
    await page.unmount()
  })

  it('refuses a disabled control, and a value of another kind than the control’s', async () => {
    const page = await mount(
      <Stack>
        <Button title="Off" disabled onPress={{ type: 'refresh' }} />
        <Switch label="On" value={false} onChange={{ type: 'refresh' }} />
      </Stack>,
    )
    await expect(page.press('Off')).rejects.toThrow(/is disabled/)
    await expect(page.change('On', 'yes')).rejects.toThrow(/takes a boolean/)
    await page.unmount()
  })

  it('presses a tab, opens a tree’s node, submits the one field, and answers yes to a question', async () => {
    const told: unknown[] = []
    const tell = (what: unknown) => void told.push(what)
    const page = await mount(
      <Stack>
        <Tabs onSelect={tell}><Tab id="a" title="A"><Text>a</Text></Tab><Tab id="b" title="B"><Text>b</Text></Tab></Tabs>
        <Tree onExpand={tell}><TreeItem id="n" title="Node" expandable /></Tree>
        <TextInput label="Name" value="Reyna" onSubmit={tell} />
        <Button title="Forget" onPress={confirmed({ title: 'Sure?' }, () => tell('forgot'))} />
      </Stack>,
    )
    await page.press('b')
    await page.change('Node', true)
    await page.submit()
    await page.press('Forget')
    expect(told).toEqual(['b', { id: 'n', open: true }, 'Reyna', 'forgot'])
    await page.unmount()
  })

  // The apps' own field keeps what a person typed (ui/useChoice.ts): with no `onChange` as long as it is drawn, with one
  // until its target renders again, when the tree says.
  it('submits what the test typed into a field, as the apps do', async () => {
    host = createMockHost({ side: 'server', manifest: { contributes: { pages: [{ id: 'find', title: 'Find', render: 'server' }] } } })
    let asks = true
    server.ui.pages.register('find', () => (
      <Stack>
        {asks ? <SearchField label="Words" value="" onSubmit={{ type: 'invoke', command: 'find' }} /> : null}
        <TextInput label="Name" value="Reyna" onChange={{ type: 'invoke', command: 'rename' }} onSubmit={{ type: 'invoke', command: 'save' }} />
      </Stack>
    ))
    const page = await host.mount('page', 'find')
    await page.change('Words', 'blue')
    await page.change('Name', 'Prince')
    expect(await page.submit('Words')).toEqual({ type: 'invoke', command: 'find', input: { value: 'blue' } })
    expect(await page.submit('Name')).toEqual({ type: 'invoke', command: 'save', input: { value: 'Prince' } })
    await page.rerender()
    expect(await page.submit('Words')).toMatchObject({ input: { value: 'blue' } })
    expect(await page.submit('Name')).toMatchObject({ input: { value: 'Reyna' } })
    // Gone from the page and back, it starts as the tree says.
    asks = false
    await page.rerender()
    asks = true
    await page.rerender()
    expect(await page.submit('Words')).toMatchObject({ input: { value: '' } })
  })

  // controlValue (ui/protocol.ts): the tree's value from the moment the mount has handled the event, drawn anew or not.
  it('a function told of what was typed has the last word: the submit sends what the tree says', async () => {
    const sent: string[] = []
    const send = (text: string) => void sent.push(text)
    function Names() {
      const [short, setShort] = useState('abc')
      return (
        <Stack>
          <TextInput label="Short" value={short} onChange={(text) => setShort(text.slice(0, 3))} onSubmit={send} />
          <TextInput label="Fixed" value="Reyna" onChange={() => undefined} onSubmit={send} />
        </Stack>
      )
    }
    const page = await mount(<Names />)
    for (const field of ['Short', 'Fixed']) {
      await page.change(field, 'abcd')
      await page.submit(field)
    }
    expect(sent).toEqual(['abc', 'Reyna'])
    await page.unmount()
  })

  it('renders again with a new context, says why a render failed, and cleans up at the unmount', async () => {
    const cleaned: string[] = []
    function Reads({ term }: { term: string }) {
      useEffect(() => () => void cleaned.push('cleaned'), [])
      if (term === 'boom') throw new Error('no such search')
      return <Text>{`results for ${term}`}</Text>
    }
    host = createMockHost({ side: 'client' })
    client.ui.pages.register('search', (context) => <Reads term={context.search ?? 'nothing'} />)
    const page = await host.mount('page', 'search')
    await page.rerender({ search: 'blue' })
    expect(JSON.stringify(page.tree)).toContain('results for blue')
    await page.rerender({ search: 'boom' })
    expect(page.error?.message).toBe('no such search')
    expect(JSON.stringify(page.tree)).toContain('results for blue')
    await page.unmount()
    expect(cleaned).toEqual(['cleaned'])
  })

  it('draws a canvas once, with a context of the test’s own', async () => {
    const drawn: string[] = []
    const page = await mount(
      <Canvas
        height={100}
        description="A dot"
        draw={(context, frame) => {
          ;(context as unknown as { fillRect(x: number, y: number, width: number, height: number): void }).fillRect(0, 0, frame.width, frame.height)
        }}
      />,
    )
    page.draw('A dot', { fillRect: (...box: number[]) => drawn.push(box.join(' ')) }, { width: 200 })
    expect(drawn).toEqual(['0 0 200 100'])
    await page.unmount()
  })

  it('tells a canvas’s onPointer of the pointer, and refuses a canvas that hears none', async () => {
    const heard: unknown[] = []
    function Pad() {
      const [at, setAt] = useState('nowhere')
      return (
        <Stack>
          <Text>{at}</Text>
          <Canvas height={100} description="A pad" draw={() => undefined} onPointer={(pointer) => {
            heard.push(pointer)
            setAt(`${pointer.x},${pointer.y}`)
          }} />
          <Canvas height={40} description="A picture" draw={() => undefined} />
        </Stack>
      )
    }
    const page = await mount(<Pad />)
    await page.pointer('A pad', { kind: 'down', x: 12, y: 30 })
    await page.pointer('A pad', { kind: 'up', x: 12, y: 30, pointer: 'touch' })
    expect(heard).toEqual([
      { kind: 'down', x: 12, y: 30, buttons: 1, pointer: 'mouse' },
      { kind: 'up', x: 12, y: 30, buttons: 0, pointer: 'touch' },
    ])
    expect(JSON.stringify(page.tree)).toContain('"text":"12,30"')
    await expect(page.pointer('A picture', { kind: 'down' })).rejects.toThrow('canvas "A picture" has no onPointer')
    await page.unmount()
  })

  it('names a search field left with Songstress’s own label by it, “Search”', async () => {
    function Find() {
      const [query, setQuery] = useState('')
      return <Stack><SearchField value={query} onChange={setQuery} /><Text>{`found ${query}`}</Text></Stack>
    }
    const page = await mount(<Find />)
    await page.change('Search', 'blue')
    expect(JSON.stringify(page.tree)).toContain('found blue')
    await page.unmount()
  })

  it('mounts what an entry registered when the test imported it again after vi.resetModules, as the starter’s tests do', async () => {
    const announced = [...(Reflect.get(globalThis, Symbol.for('songstress.ui')) as unknown[])]
    try {
      host = createMockHost({ side: 'client', manifest: { contributes: { pages: [{ id: 'again', title: 'Again', render: 'client' }] } } })
      vi.resetModules()
      // A second copy of the runtime, as the entry's own import of it is after the reset.
      const ui = await import('../ui')
      const { jsx } = await import('../ui/jsx-runtime')
      const { songstress: entry } = await import('../client')
      function Again() {
        const [count, setCount] = ui.useState(0)
        return jsx(ui.Button, { title: `Pressed ${count}`, onPress: () => setCount((was) => was + 1) })
      }
      entry.ui.pages.register('again', () => jsx(Again, {}))
      const page = await host.mount('page', 'again')
      await page.press('Pressed 0')
      expect(JSON.stringify(page.tree)).toContain('Pressed 1')
      await page.unmount()
    } finally {
      Reflect.set(globalThis, Symbol.for('songstress.ui'), announced)
    }
  })

  it('after vi.resetModules, renders each element with the copy that made it, and refuses a component of the other copy, saying why', async () => {
    const announced = [...(Reflect.get(globalThis, Symbol.for('songstress.ui')) as unknown[])]
    try {
      host = createMockHost({ side: 'client', manifest: { contributes: { pages: [{ id: 'theirs', title: 'Theirs', render: 'client' }] } } })
      vi.resetModules()
      // The entry's copy, announced after the test's own.
      const entryUi = await import('../ui')
      const { jsx } = await import('../ui/jsx-runtime')
      const { songstress: entry } = await import('../client')
      function Count() {
        const [count, setCount] = entryUi.useState(0)
        return jsx(entryUi.Button, { title: `Theirs ${count}`, onPress: () => setCount((was) => was + 1) })
      }
      entry.ui.pages.register('theirs', () => jsx(Count, {}))

      // The test's own JSX, and its own hooks: drawn by the test's copy.
      function Ours() {
        const [count, setCount] = useState(0)
        return <Button title={`Ours ${count}`} onPress={() => setCount((was) => was + 1)} />
      }
      const ours = await mount(<Ours />)
      await ours.press('Ours 0')
      expect(JSON.stringify(ours.tree)).toContain('Ours 1')
      await ours.unmount()

      // What the entry registered: drawn by the entry's copy.
      const theirs = await host.mount('page', 'theirs')
      await theirs.press('Theirs 0')
      expect(JSON.stringify(theirs.tree)).toContain('Theirs 1')
      await theirs.unmount()

      // The entry's component in an element of the test's own: refused, saying why.
      const mixed = await mount(<Count />)
      expect(mixed.error?.message).toMatch(/^A hook of songstress\/ui ran outside a component this copy of songstress\/ui renders: call it in a component’s body\. In a test, vi\.resetModules/)
      await mixed.unmount()
    } finally {
      Reflect.set(globalThis, Symbol.for('songstress.ui'), announced)
    }
  })

  it('hands what a canvas’s draw throws to the test', async () => {
    const page = await mount(
      <Canvas
        height={40}
        description="Fails"
        draw={() => {
          throw new Error('no paint')
        }}
      />,
    )
    expect(() => page.draw('Fails', {})).toThrow('no paint')
    expect(() => page.draw('Fails', {}, { width: 10 })).toThrow('no paint')
    await page.unmount()
  })

  it('renders a component of songstress/ui called as a function, as JSX of it', async () => {
    host = createMockHost({ side: 'client', manifest: { contributes: { pages: [{ id: 'called', title: 'Called', render: 'client' }] } } })
    client.ui.pages.register('called', () => Text({ text: 'called as a function' }))
    const page = await host.mount('page', 'called')
    expect(JSON.stringify(page.tree)).toContain('called as a function')
    await page.unmount()
  })

  it('renders a hand-written tree when what is under the runtimes’ key is no list', async () => {
    const announced = Reflect.get(globalThis, Symbol.for('songstress.ui'))
    try {
      Reflect.set(globalThis, Symbol.for('songstress.ui'), { left: 'by an older SDK' })
      host = createMockHost({ side: 'client', manifest: { contributes: { pages: [{ id: 'plain', title: 'Plain', render: 'client' }] } } })
      client.ui.pages.register('plain', () => ({ type: 'detail', children: [{ type: 'text', text: 'plain' }] }))
      expect(await host.render('page', 'plain')).toMatchObject({ ok: true, tree: { children: [{ type: 'text', text: 'plain' }] } })
    } finally {
      Reflect.set(globalThis, Symbol.for('songstress.ui'), announced)
    }
  })
})

describe('what a mounted target draws', () => {
  it('is the same shape for every kind: the screen, the panel, the overlay or the status item itself, null when none is drawn', async () => {
    host = createMockHost({ side: 'client' })
    client.ui.pages.register('page', () => <Text>On the page</Text>)
    client.ui.panels.register('panel', () => <Text>In the panel</Text>)
    client.ui.overlays.register('overlay', () => <Text>Over the art</Text>)
    client.ui.status.register('status', () => ({ text: 'Synced' }))
    client.ui.panels.register('quiet', () => null)
    client.ui.status.register('silent', () => null)
    // More than an overlay holds: no app draws it.
    client.ui.overlays.register('crowded', () => ({ children: Array.from({ length: UI_CAPS.overlayNodes + 1 }, () => ({ type: 'text', text: 'One more' })) }))
    const page = await host.mount('page', 'page')
    const panel = await host.mount('panel', 'panel')
    const overlay = await host.mount('overlay', 'overlay')
    const status = await host.mount('status', 'status')
    expect(page.drawn).toEqual(page.tree.ok ? page.tree.tree : 'a page drawn')
    expect(page.drawn).toMatchObject({ type: 'detail', children: [{ type: 'text', text: 'On the page' }] })
    expect(panel.drawn?.children).toEqual([{ type: 'text', text: 'In the panel' }])
    expect(overlay.drawn?.children).toEqual([{ type: 'text', text: 'Over the art' }])
    expect(status.drawn).toEqual({ text: 'Synced' })
    expect(status.drawn).toEqual(status.tree)
    for (const none of [await host.mount('panel', 'quiet'), await host.mount('status', 'silent'), await host.mount('overlay', 'crowded')]) expect(none.drawn).toBeNull()
  })
})

// A mounted target tells a change as the app's mounted session does (sandbox/mounts.ts's subscribe): a test waits for
// what lands later on that word, never by re-reading the tree on a clock.
describe('a mounted target’s changes', () => {
  /** A promise the test resolves, and a component that shows "landed" once it has. */
  function later() {
    let land = () => undefined as void
    const landing = new Promise<void>((resolve) => (land = resolve))
    function Late() {
      const [said, say] = useState('waiting')
      useEffect(() => void landing.then(() => say('landed')), [])
      return <Text>{said}</Text>
    }
    return { land, Late }
  }
  const words = (tree: unknown) => JSON.stringify(tree)

  it('tells each change it holds: a state change that lands later, with no timer in the test', async () => {
    const { land, Late } = later()
    host = createMockHost({ side: 'client' })
    client.ui.panels.register('late', () => <Late />)
    const panel = await host.mount('panel', 'late')
    expect(words(panel.drawn)).toContain('waiting')
    const told: number[] = []
    const shown = new Promise<void>((resolve) => {
      const listening = panel.subscribe(() => {
        told.push(panel.renders)
        if (!words(panel.drawn).includes('landed')) return
        listening.dispose()
        resolve()
      })
    })
    land()
    await shown
    expect(words(panel.drawn)).toContain('landed')
    expect(told).toEqual([panel.renders])
  })

  it('tells a mount of its own element, and one stopped is told no more', async () => {
    const { land, Late } = later()
    host = createMockHost({ side: 'client' })
    const page = await mount(<Late />)
    let told = 0
    page.subscribe(() => void (told += 1)).dispose()
    const shown = new Promise<void>((resolve) => page.subscribe(() => resolve()))
    land()
    await shown
    expect(words(page.drawn)).toContain('landed')
    expect(told).toBe(0)
    await page.unmount()
  })

  it('waits until what it shows holds: at once when it holds now, else at the change that makes it hold', async () => {
    const { land, Late } = later()
    host = createMockHost({ side: 'client' })
    client.ui.panels.register('late', () => <Late />)
    const panel = await host.mount('panel', 'late')
    await panel.until(({ drawn }) => words(drawn).includes('waiting'))
    const renders = panel.renders
    let landed = false
    const shown = panel.until(({ drawn }) => words(drawn).includes('landed')).then(() => (landed = true))
    await Promise.resolve()
    expect(landed).toBe(false)
    land()
    await shown
    expect(words(panel.drawn)).toContain('landed')
    expect(panel.renders).toBe(renders + 1)
  })

  it('refuses a wait whose target goes first, or whose question throws', async () => {
    host = createMockHost({ side: 'client' })
    const page = await mount(<Text>here</Text>)
    await expect(
      page.until(() => {
        throw new Error('no such row')
      }),
    ).rejects.toThrow('no such row')
    const never = page.until(({ drawn }) => words(drawn).includes('gone'))
    await page.unmount()
    await expect(never).rejects.toThrow('was unmounted before what it waited for showed')
    await expect(page.until(() => false)).rejects.toThrow('was unmounted before')
  })
})

