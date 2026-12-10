import { readFileSync } from 'node:fs'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { Action } from '../../api/ui'
import {
  AlbumItem,
  ArtistItem,
  Badge,
  Box,
  Button,
  Callout,
  Checkbox,
  Collapsible,
  Cover,
  DatePicker,
  Divider,
  Empty,
  Glyph,
  Grid,
  HStack,
  IconButton,
  Image,
  List,
  ListItem,
  MediaCard,
  Menu,
  MenuOption,
  PlayButton,
  PlaylistItem,
  Progress,
  ProseText,
  readScreen,
  SearchField,
  Section,
  Segmented,
  Select,
  Shelf,
  Skeleton,
  Slider,
  SongItem,
  Spacer,
  Sprite,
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
  type UiElement,
} from '../../ui'
import { CONTEXT, find, handlerOf, stage, type Stage } from './harness'

// Conformance cases 26 to 33 (design section 9): mixing and shape.

let on: Stage
beforeEach(() => {
  on = stage()
})
afterEach(() => on.end())

const invoke = (command: string, input?: unknown): Action => (input === undefined ? { type: 'invoke', command } : { type: 'invoke', command, input })
const page = async (element: () => unknown, kind: 'page' | 'panel' | 'status' = 'page') => on.register(element as () => UiElement, { kind })(CONTEXT)

describe('mixing and shape', () => {
  it('26. a hand-written block among JSX children is kept; text is a text block; null and booleans draw nothing; lists flatten', async () => {
    const tree = await page(() => (
      <Stack>
        {{ type: 'badge', text: 'By hand' }}
        words
        {null}
        {false}
        {true}
        {[<Text key="a">a</Text>, [<Text key="b">b</Text>]]}
      </Stack>
    ))
    expect(tree).toEqual({
      type: 'detail',
      children: [{ type: 'stack', children: [{ type: 'badge', text: 'By hand' }, { type: 'text', text: 'words' }, { type: 'text', text: 'a', key: 'a' }, { type: 'text', text: 'b', key: 'b' }] }],
    })
  })

  it('27. a component may answer a hand-written screen, and it is the page’s screen', async () => {
    const screen = { type: 'list', sections: [{ items: [{ type: 'row', id: 'a', title: 'A' }] }] }
    function Screen() {
      return screen as unknown as UiElement
    }
    expect(await page(() => <Screen />)).toEqual(screen)
  })

  it('28. a renderer that answers a hand-written tree is passed through untouched', async () => {
    const tree = { type: 'detail', children: [{ type: 'text', text: 'as written', extra: 1 }] }
    expect(await page(() => tree)).toBe(tree)
  })

  it('29. a page’s blocks are a detail; a panel’s are { children }; none is a null panel; a status item is its one object', async () => {
    expect(await page(() => <Text>page</Text>)).toEqual({ type: 'detail', children: [{ type: 'text', text: 'page' }] })
    expect(await page(() => <Text>panel</Text>, 'panel')).toEqual({ children: [{ type: 'text', text: 'panel' }] })
    expect(await page(() => <>{null}</>, 'panel')).toBeNull()
    function Status() {
      return { text: '12 min', icon: 'timer' } as unknown as UiElement
    }
    expect(await page(() => <Status />, 'status')).toEqual({ text: '12 min', icon: 'timer' })
  })

  it('30. false, 0 and "" reach the tree as written', async () => {
    const tree = await page(() => <Switch label="Off" value={false} />)
    expect(find(tree, (node) => node.type === 'switch')).toEqual({ type: 'switch', label: 'Off', value: false })
    const slider = await page(() => <Slider label="Zero" value={0} minimum={0} maximum={1} />)
    expect(find(slider, (node) => node.type === 'slider')).toMatchObject({ value: 0, minimum: 0 })
    const field = await page(() => <TextInput label="Empty" value="" />)
    expect(find(field, (node) => node.type === 'text-field')).toMatchObject({ value: '' })
  })

  // 99 (the Playground's lessons): a hand-written node is taken wherever a component's output is, a Fragment's
  // children too, on either side, in one pass and mounted, render after render.
  describe('99. a hand-written block in a Fragment, nested Fragments, a conditional and a keyed list is kept', () => {
    const raw = (text: string, key?: string) => (key === undefined ? { type: 'text', text } : { type: 'text', text, key })
    const tree = (shown: boolean) => (
      <Stack>
        <>{raw('in a fragment') as never}</>
        <>
          <Text>beside it</Text>
          <>{raw('two fragments deep') as never}</>
        </>
        {shown ? <>{raw('shown') as never}</> : null}
        <>{(['a', 'b'] as const).map((key) => raw(`row ${key}`, key) as never)}</>
      </Stack>
    )
    const blocks = (shown: boolean) => [
      raw('in a fragment'),
      { type: 'text', text: 'beside it' },
      raw('two fragments deep'),
      ...(shown ? [raw('shown')] : []),
      raw('row a', 'a'),
      raw('row b', 'b'),
    ]
    const want = (shown: boolean) => ({ type: 'detail', children: [{ type: 'stack', children: blocks(shown) }] })

    it.each(['client', 'server'] as const)('in one pass, %s side', async (side) => {
      expect(await on.register(() => tree(true), { side })(CONTEXT)).toEqual(want(true))
      // A renderer's answer that is a Fragment of its own, with the node at its top.
      expect(await on.register(() => <>{raw('at the top') as never}</>, { side, id: 'top' })(CONTEXT)).toEqual({ type: 'detail', children: [raw('at the top')] })
    })

    it('mounted in client code, across renders that take a node away and bring it back', async () => {
      function Toggles() {
        const [shown, setShown] = useState(true)
        return (
          <Stack>
            <Button title="Toggle" onPress={() => setShown(!shown)} />
            {tree(shown)}
          </Stack>
        )
      }
      const mounted = on.register(() => <Toggles />)
      const first = await on.mount(mounted)
      // The stack the tree draws, under the outer one the button stands in.
      const inner = (update: { tree?: unknown }) => find(update.tree, (node) => node.type === 'stack' && (node.children as { type?: string }[])[0]?.type === 'text')
      expect(inner(first)).toEqual({ type: 'stack', children: blocks(true) })
      for (const shown of [false, true, false]) {
        expect((await on.event(mounted, handlerOf(on.pushes.at(-1)?.tree ?? first.tree, 'Toggle'))).error).toBeUndefined()
        await on.flush()
        const last = on.pushes.at(-1) as { tree?: unknown; error?: unknown }
        expect([last.error, inner(last)]).toEqual([undefined, { type: 'stack', children: blocks(shown) }])
      }
    })
  })

  describe('100. a tree node whose children draw nothing holds none: an expandable one still opens, in every reader', () => {
    // A lazy node as code writes it: the nodes under it are a list not loaded yet.
    const folders = (loaded?: string[], open = false) => (
      <Tree>
        <TreeItem id="jazz" title="Jazz" expandable>
          {open ? <TreeItem id="loading" title="Loading" /> : null}
          {loaded?.map((name) => <TreeItem key={name} id={name} title={name} />)}
        </TreeItem>
        <TreeItem id="rock" title="Rock" expandable>{[]}</TreeItem>
        <TreeItem id="pop" title="Pop">{null}</TreeItem>
      </Tree>
    )
    const lazy = [
      { type: 'node', id: 'jazz', title: 'Jazz', expandable: true },
      { type: 'node', id: 'rock', title: 'Rock', expandable: true },
      { type: 'node', id: 'pop', title: 'Pop' },
    ]
    const treeOf = (answer: unknown) => find(answer, (node) => node.type === 'tree')

    it.each(['client', 'server'] as const)('drawn on the %s side, and as the apps read it', async (side) => {
      const tree = treeOf(await on.register(() => folders(), { side })(CONTEXT))
      expect(tree).toEqual({ type: 'tree', nodes: lazy })
      expect(readScreen({ type: 'detail', children: [tree] })).toEqual({ ok: true, tree: { type: 'detail', children: [{ type: 'tree', nodes: lazy }] } })
      // Once loaded, what is under it is given, and the apps ask for nothing.
      const loaded = treeOf(await on.register(() => folders(['Bebop']), { side, id: 'loaded' })(CONTEXT)) as { nodes: unknown[] }
      const bebop = { type: 'node', id: 'Bebop', key: 'Bebop', title: 'Bebop' }
      expect(loaded.nodes[0]).toEqual({ type: 'node', id: 'jazz', title: 'Jazz', expandable: true, children: [bebop] })
      const read = readScreen({ type: 'tree', nodes: [loaded.nodes[0]] })
      expect(read).toEqual({ ok: true, tree: { type: 'tree', nodes: [{ type: 'node', id: 'jazz', title: 'Jazz', children: [bebop] }] } })
    })

    it('a hand-written node with children: [] is read as one with none given', () => {
      const tree = { type: 'tree', nodes: [{ type: 'node', id: 'jazz', title: 'Jazz', expandable: true, children: [] }, { type: 'node', id: 'pop', title: 'Pop', children: [] }] }
      expect(readScreen(tree)).toEqual({ ok: true, tree: { type: 'tree', nodes: [lazy[0], lazy[2]] } })
    })
  })

  describe('101. a row with no id is drawn by no reader, and the log says which list, which row and what to add, once', () => {
    // Ids as code may lose them: a field the data lacks, a number.
    const rows = [
      { id: 'kept', title: 'Kept' },
      { id: undefined, title: 'Night radio' },
      { id: '', title: 'Empty' },
      { id: 7, title: 'A number' },
    ] as unknown as { id: string; title: string }[]
    const played = () => (
      <Stack>
        <List title="Played lately">{rows.map((row, at) => <ListItem key={at} id={row.id} title={row.title} />)}</List>
        <Tree>
          <TreeItem id="jazz" title="Jazz">
            <TreeItem id={undefined as unknown as string} title="Bebop" />
          </TreeItem>
        </Tree>
        <List>{[<ListItem key="a" id="a" title="Named" />]}</List>
      </Stack>
    )
    const LIST = 'the list "Played lately": rows 2 ("Night radio"), 3 ("Empty") and 4 ("A number") have no id, so no app draws them: give each an id, a text unique in its list'
    const NODE = 'the tree node "Jazz": node 1 ("Bebop") has no id, so no app draws it: give it an id, a text unique in its list'
    // What the log said of rows no app draws, past the target's id.
    const unnamed = () => on.said.filter((line) => line.includes('no app draws')).map((line) => line.slice(line.indexOf(': ') + 2))

    it.each(['client', 'server'] as const)('in one pass on the %s side: the rows are left out, and each list is said once', async (side) => {
      const render = on.register(played, { side, id: `played-${side}` })
      const tree = await render(CONTEXT)
      await render(CONTEXT)
      const read = readScreen(tree)
      expect(find(read, (node) => node.type === 'list' && node.title === 'Played lately')).toEqual({ type: 'list', title: 'Played lately', items: [{ type: 'row', id: 'kept', key: '0', title: 'Kept' }] })
      expect(find(read, (node) => node.type === 'node' && node.id === 'jazz')).toEqual({ type: 'node', id: 'jazz', title: 'Jazz', children: [] })
      expect(unnamed()).toEqual([LIST, NODE])
    })

    it('mounted: render after render, each list is said once, and a list whose rows are all named never', async () => {
      const render = on.register(played, { id: 'played-mounted' })
      await on.mount(render)
      await on.context(render)
      expect(unnamed()).toEqual([LIST, NODE])
    })
  })

  it('31. an element inside a hand-written object is left out, and said once', async () => {
    const tree = await page(() => <Stack>{{ type: 'section', children: [<Text key="x">inside</Text>] } as never}</Stack>)
    expect(tree).toEqual({ type: 'detail', children: [{ type: 'stack', children: [{ type: 'section', children: [] }] }] })
    await page(() => <Stack>{{ type: 'section', children: [<Text key="x">inside</Text>] } as never}</Stack>)
    expect(on.said.filter((line) => line.includes('an element inside a plain object'))).toHaveLength(1)
  })
})

/** Every tree of the fixture files of vocabulary 3. */
const FIXTURES = ['layout', 'content', 'controls', 'collections', 'panel'].flatMap(
  (name) => (JSON.parse(readFileSync(new URL(`../../../testdata/ui-v3/${name}.json`, import.meta.url), 'utf8')) as { trees: unknown[] }).trees,
)
const node = (test: (node: Record<string, unknown>) => boolean) => find(FIXTURES, test)
const of = (type: string, test: (node: Record<string, unknown>) => boolean = () => true) => node((each) => each.type === type && test(each))

const navigate: Action = { type: 'navigate', to: { page: 'song', params: { id: 'r1' } } }

/** One case a component: what it renders, and the node of the fixtures it must be. */
const COMPONENTS: [string, () => unknown, Record<string, unknown> | undefined][] = [
  ['Stack', () => <Stack key="stack-none" gap="none" padding="xsmall" align="start" justify="start"><Text>Gap none</Text><Text>Beside it</Text></Stack>, of('stack', (each) => each.key === 'stack-none')],
  ['HStack', () => <HStack wrap={false} gap="small" align="center"><Text grow>Takes the room</Text><Badge width="hug">New</Badge></HStack>, of('stack', (each) => each.direction === 'horizontal')],
  ['Grid', () => <Grid columns={3} gap="large" padding="small"><Text>A</Text><Text>B</Text><Text>C</Text><Text>D</Text></Grid>, of('grid', (each) => each.columns === 3)],
  ['Box', () => <Box variant="card" padding="large" gap="small" align="center"><Text>A card</Text><Text>Its second line</Text></Box>, of('box', (each) => each.variant === 'card' && each.padding === 'large')],
  ['Section', () => <Section title="A section" footer="What it is for."><Text>Inside the section</Text></Section>, of('section')],
  ['Spacer', () => <Spacer size="large" grow />, of('spacer')],
  ['Divider', () => <Divider key="rule" />, of('divider')],
  ['Collapsible', () => <Collapsible title="More" open onChange={invoke('fold', { id: 'more' })}><Text>Shown open</Text></Collapsible>, of('collapsible')],
  ['Tabs and Tab', () => (
    <Tabs value="week" onSelect={invoke('tab')}>
      <Tab id="day" title="Today" icon="calendar"><Text>Twelve plays</Text></Tab>
      <Tab id="week" title="This week"><Text>Ninety plays</Text></Tab>
    </Tabs>
  ), of('tabs')],
  ['Text', () => <Text style="heading" tone="accent">A heading</Text>, of('text', (each) => each.text === 'A heading')],
  ['ProseText', () => <ProseText>{'A paragraph with *emphasis*.\n\n- one\n- two\n\nRead [the docs](https://songstress.app/docs).'}</ProseText>, of('prose')],
  ['Glyph', () => <Glyph name="heart" size="medium" tone="danger" />, of('icon', (each) => each.name === 'heart')],
  ['Image', () => <Image source={{ asset: 'assets/mark.png' }} description="The mark" shape="circle" />, of('image', (each) => each.shape === 'circle')],
  ['Sprite', () => (
    <Sprite source={{ asset: 'assets/pet.webp' }} frameWidth={192} frameHeight={208} frames={6} row={1} rate={10} loop={false} then={{ row: 0, frames: 6, rate: 8, loop: true }} playing size="large" description="The pet waves, then sits" />
  ), of('sprite', (each) => each.then !== undefined)],
  ['Cover', () => <Cover of="album" id="al-1" size="medium" description="Kind of Blue" />, of('cover', (each) => each.description === 'Kind of Blue')],
  ['Badge', () => <Badge tone="warning">Beta</Badge>, of('badge', (each) => each.text === 'Beta')],
  ['Progress', () => <Progress value={1} variant="ring" />, of('progress', (each) => each.variant === 'ring' && each.value === 1)],
  ['Callout', () => <Callout tone="success" title="All synced" text="Nothing left to send." buttonTitle="Open" onPress={{ type: 'navigate', to: { page: 'recent' } }} />, of('banner')],
  ['Empty', () => <Empty title="Nothing played yet" text="Play a song to see it here." icon="music" buttonTitle="Refresh" onPress={{ type: 'refresh' }} />, of('empty', (each) => each.button !== undefined)],
  ['Skeleton', () => <Skeleton shape="row" count={4} />, of('skeleton', (each) => each.shape === 'row')],
  ['Button', () => <Button title="Saving" icon="sync" busy onPress={invoke('save')} />, of('button', (each) => each.title === 'Saving')],
  ['IconButton', () => <IconButton icon="heart" label="Like" emphasis="primary" onPress={invoke('like')} />, of('icon-button', (each) => each.label === 'Like')],
  ['Menu and MenuOption', () => (
    <Menu title="More" icon="more">
      <MenuOption title="Share" icon="share" onSelect={{ type: 'share', text: 'A song' }} />
      <MenuOption title="Remove" destructive onSelect={invoke('remove')} />
    </Menu>
  ), of('menu')],
  ['Switch', () => <Switch label="Scrobble" help="Send what you play." value onChange={invoke('set', { key: 'scrobble' })} />, of('switch', (each) => each.label === 'Scrobble')],
  ['Checkbox', () => <Checkbox label="Only loved songs" value={false} disabled onChange={invoke('set', { key: 'loved' })} />, of('checkbox')],
  ['Slider', () => <Slider label="Volume" value={40} minimum={0} maximum={100} step={5} onChange={invoke('set', { key: 'volume' })} />, of('slider')],
  ['Select', () => (
    <Select label="Service" placeholder="Pick a service" value="b" options={[{ value: 'a', title: 'Last.fm' }, { value: 'b', title: 'ListenBrainz' }]} onChange={invoke('set', { key: 'service' })} />
  ), of('select')],
  ['Segmented', () => (
    <Segmented label="Range" value="week" options={[{ value: 'day', title: 'Day' }, { value: 'week', title: 'Week' }, { value: 'year', title: 'Year' }]} onChange={invoke('range')} />
  ), of('segmented', (each) => each.label === 'Range')],
  ['TextInput', () => <TextInput label="Name" value="Reyna" placeholder="Your name" maxLength={40} onChange={invoke('name')} onSubmit={invoke('save-name')} />, of('text-field', (each) => each.label === 'Name')],
  ['SearchField', () => <SearchField value="blue" label="Search plays" placeholder="Search" onChange={invoke('search')} onSubmit={invoke('search', { now: true })} />, of('search-field')],
  ['DatePicker', () => <DatePicker label="Since" value="2026-11-01" minimum="2026-01-01" maximum="2026-12-31" onChange={invoke('since')} />, of('date-picker')],
  ['List', () => (
    <List><ListItem id="p1" title="Similar: So What" leading={<Cover of="song" id="so-2" size="small" />} /></List>
  ), of('list', (each) => each.title === undefined)],
  ['ListItem', () => (
    <List>
      <ListItem
        key="row-r1"
        id="r1"
        title="Blue in Green"
        subtitle="Miles Davis"
        leading={<Cover of="album" id="al-1" size="small" />}
        trailing={<Switch label="Loved" value onChange={invoke('love', { id: 'r1' })} />}
        badge={<Badge tone="accent">Top</Badge>}
        onPress={navigate}
        menu={<MenuOption title="Queue" onSelect={{ type: 'queue', what: { songIds: ['so-1'] }, next: true }} />}
      />
    </List>
  ), of('row', (each) => each.id === 'r1')],
  ['Table', () => (
    <Table
      columns={[{ id: 'song', title: 'Song' }, { id: 'state', title: 'State' }, { id: 'done', title: 'Done', align: 'end' }, { id: 'at', title: 'When', align: 'end' }]}
      rows={[
        { id: 't1', cells: ['Blue in Green', { type: 'badge', text: 'Sent', tone: 'success' }, { type: 'progress', value: 1 }, { type: 'time', at: '2026-11-27T08:30:00Z' }], onPress: invoke('open', { id: 't1' }) },
        { id: 't2', cells: [{ type: 'text', text: 'So What', tone: 'muted' }, { type: 'badge', text: 'Waiting' }, { type: 'progress', value: 0.25 }, { type: 'time', at: '2026-11-26T22:05:30+08:00' }] },
      ]}
      empty={{ title: 'Nothing sent yet' }}
    />
  ), of('table')],
  ['Tree and TreeItem', () => (
    <Tree onExpand={invoke('expand')}>
      <TreeItem id="n1" key="year-2026" title="2026" open>
        <TreeItem id="n1-1" title="November" expandable />
        <SongItem id="so-1" />
      </TreeItem>
      <TreeItem id="n2" title="2025" expandable trailing={<Badge>312</Badge>} />
    </Tree>
  ), of('tree')],
  ['Shelf and MediaCard', () => (
    <Shelf title="For you">
      <MediaCard key="card-c1" id="c1" title="This week" subtitle="42 plays" />
      <AlbumItem id="al-1" />
    </Shelf>
  ), of('shelf')],
  ['MediaCard', () => (
    <MediaCard id="c2" title="Charts" image={{ cover: 'playlist', id: 'pl-1' }} onPress={invoke('charts')} menu={<MenuOption title="Hide" onSelect={invoke('hide', { id: 'c2' })} />} grow />
  ), of('card', (each) => each.id === 'c2')],
  ['SongItem', () => <SongItem key="song-3" id="so-3" />, of('song', (each) => each.key === 'song-3')],
  ['ArtistItem', () => <ArtistItem key="artist" id="ar-1" />, of('artist', (each) => each.key === 'artist')],
  ['PlaylistItem', () => <PlaylistItem id="pl-1" />, of('playlist', (each) => each.key === undefined)],
  ['PlayButton', () => <PlayButton what={{ songIds: ['so-1', 'so-2'] }} title="Play both" />, of('play-button', (each) => each.title === 'Play both')],
]

describe('every component emits its node', () => {
  it.each(COMPONENTS)('32. %s emits the node the fixtures hold', async (_name, render, expected) => {
    expect(expected).toBeDefined()
    const tree = (await page(render)) as { children: unknown[] }
    const made = find(tree.children, (each) => each.type === expected?.type)
    expect(made).toEqual(expected)
  })

  it.each(COMPONENTS)('33. the reader keeps what %s renders whole', async (_name, render) => {
    const tree = await page(render)
    expect(readScreen(JSON.parse(JSON.stringify(tree)))).toEqual({ ok: true, tree })
  })
})
