import { afterEach, describe, expect, it } from 'vitest'
import type { Action, Song } from '../api/index'
import { songstress as client } from '../client'
import { songstress as server } from '../server'
import { Button, Canvas, confirmed, Stack, Switch, Text, TextInput, useEffect, useState } from '../ui'
import { createMockHost, mount, type MockHost } from '../testing'

// What the mock app carries out of an action a mounted target gave back
// (acts.ts), as the apps carry it out: a test of "add to queue" reads the
// queue and its code hears onQueueChange, with nothing emitted by hand.

const song = (id: string, more: Partial<Song> = {}): Song => ({ id, title: id.toUpperCase(), artist: 'Miles Davis', ...more })
const LISTENS = { 'listening.read': { reason: 'Show what is to come.' } }
const said = (tree: unknown) => JSON.stringify(tree)

let host: MockHost | undefined
afterEach(() => {
  host?.remove()
  host = undefined
})

function UpNext() {
  const [left, setLeft] = useState<number | null>(null)
  useEffect(() => {
    const heard = client.hooks.onQueueChange((queue) => setLeft(queue.songs.length - queue.index - 1))
    return () => heard.dispose()
  }, [])
  return (
    <Stack>
      <Text>{left === null ? 'Nothing heard' : `${left} to come`}</Text>
      <Button title="Play next" onPress={{ type: 'queue', what: { songIds: ['s3', 'gone'] }, next: true }} />
      <Button title="Queue the album" onPress={{ type: 'queue', what: { albumId: 'al1' } }} />
    </Stack>
  )
}

describe('the mock app carries out what a press gave back', () => {
  it('a queue action: its songs join what is still to come, next or last, and onQueueChange is heard', async () => {
    host = createMockHost({
      side: 'client',
      manifest: { permissions: LISTENS, hooks: { client: ['onQueueChange'] }, contributes: { pages: [{ id: 'up-next', title: 'Up next', render: 'client' }] } },
      player: { queue: [song('s1'), song('s2')], playing: true },
      library: { songs: [song('s3'), song('s4', { albumId: 'al1' }), song('s5', { albumId: 'al1' })] },
    })
    client.ui.pages.register('up-next', () => <UpNext />)
    const page = await host.mount('page', 'up-next')
    expect(said(page.tree)).toContain('Nothing heard')
    // Still handed back; an id the library does not serve is left out; what plays is never touched.
    expect(await page.press('Play next')).toEqual({ type: 'queue', what: { songIds: ['s3', 'gone'] }, next: true })
    expect(host.player).toMatchObject({ queue: ['s1', 's3', 's2'], song: 's1', playing: true })
    expect(said(page.tree)).toContain('2 to come')
    await page.press('Queue the album')
    expect(host.player.queue).toEqual(['s1', 's3', 's2', 's4', 's5'])
    expect(said(page.tree)).toContain('4 to come')
    await page.unmount()
  })

  it('a play action: its songs replace the queue from the first, told as the app tells it; none known changes nothing', async () => {
    host = createMockHost({
      side: 'client',
      manifest: { permissions: LISTENS, hooks: { client: ['onTrackChange', 'onPlay', 'onQueueChange'] } },
      player: { queue: [song('s1')] },
      library: { songs: [song('s2'), song('s3')], playlists: [{ id: 'p1', name: 'Late', ownerId: 'member', public: false, songIds: ['s3', 'gone', 's2'] }] },
    })
    const heard: unknown[] = []
    client.hooks.onTrackChange((playing) => void heard.push(['track', playing?.id]))
    client.hooks.onPlay((playing) => void heard.push(['play', playing?.id]))
    client.hooks.onQueueChange((queue) => void heard.push(['queue', queue.songs.map((each) => each.id), queue.index]))
    const page = await mount(
      <Stack>
        <Button title="Play the list" onPress={{ type: 'play', what: { playlistId: 'p1' } }} />
        <Button title="Play nothing" onPress={{ type: 'play', what: { songIds: ['gone'] } }} />
      </Stack>,
    )
    await page.press('Play the list')
    expect(host.player).toMatchObject({ queue: ['s3', 's2'], song: 's3', playing: true })
    expect(heard).toEqual([['track', 's3'], ['play', 's3'], ['queue', ['s3', 's2'], 0]])
    await page.press('Play nothing')
    expect(host.player.queue).toEqual(['s3', 's2'])
    expect(heard).toHaveLength(3)
    await page.unmount()
  })

  it('tells no hook while the member listens privately, nor one the manifest does not list; the queue changes all the same', async () => {
    const heard: unknown[] = []
    for (const [privately, hooks] of [[['member'], ['onQueueChange']], [[], ['onTrackChange']]] as const) {
      host?.remove()
      host = createMockHost({ side: 'client', manifest: { permissions: LISTENS, hooks: { client: [...hooks] } }, player: { library: [song('s2')] }, library: { privately: [...privately] } })
      client.hooks.onQueueChange(() => void heard.push('queue'))
      const page = await mount(<Button title="Queue" onPress={{ type: 'queue', what: { songIds: ['s2'] } }} />)
      await page.press('Queue')
      expect(host.player.queue).toEqual(['s2'])
      await page.unmount()
    }
    expect(heard).toEqual([])
  })

  it('a navigate action opens its page, a refresh renders again, a confirm is answered yes and its action carried out', async () => {
    host = createMockHost({ side: 'client', player: { library: [song('s2')] } })
    const page = await mount(
      <Stack>
        <Button title="Open" onPress={{ type: 'navigate', to: { view: 'stats' } }} />
        <Button title="Again" onPress={{ type: 'refresh' }} />
        <Button title="Sure" onPress={confirmed({ title: 'Queue it?' }, { type: 'queue', what: { songIds: ['s2'] } })} />
        <Button title="Run" onPress={{ type: 'invoke', command: 'sync' }} />
      </Stack>,
    )
    await page.press('Open')
    expect(host.navigated).toEqual([{ view: 'stats' }])
    const renders = page.renders
    await page.press('Again')
    expect(page.renders).toBe(renders + 1)
    await page.press('Sure')
    expect(host.player.queue).toEqual(['s2'])
    // Handed back only: the test runs the command.
    expect(await page.press('Run')).toEqual({ type: 'invoke', command: 'sync' })
    await page.unmount()
  })

  it('a press of a control client code hears is a person’s press: its function may replace what plays', async () => {
    host = createMockHost({ side: 'client', player: { queue: [song('s1')], playing: true, library: [song('s2')] } })
    const page = await mount(<Button title="Mix" onPress={() => client.player.playSongs(['s2'])} />)
    await page.press('Mix')
    expect(host.player.song).toBe('s2')
    await page.unmount()
  })

  // The apps count a use of a control client code hears as a person's press, on whatever it is mounted, and of a
  // canvas's pointer only a press down (packages/app's sandbox/mounts.ts, fire). Each use here replaces what plays,
  // which only a press allows; five of the player's changes a second, refused ones counted, as the apps pace them.
  it('a use client code hears is a press on a page and a panel: a press, a change, a submit, a pointer only going down', async () => {
    host = createMockHost({ side: 'client', player: { queue: [song('s1')], playing: true, library: ['s2', 's3', 's4', 's5', 's6'].map((id) => song(id)) } })
    const refused: string[] = []
    const mix = (id: string) => () => void client.player.playSongs([id]).catch(() => refused.push(id))
    client.ui.pages.register('page', () => (
      <Stack>
        <Button title="Mix" onPress={mix('s2')} />
        <Canvas height={40} description="Pad" draw={() => undefined} onPointer={(pointer) => mix(pointer.kind === 'down' ? 's6' : 's5')()} />
      </Stack>
    ))
    client.ui.panels.register('panel', () => (
      <Stack>
        <Switch label="Loud" value={false} onChange={mix('s3')} />
        <TextInput label="Name" value="" onSubmit={mix('s4')} />
      </Stack>
    ))
    const page = await host.mount('page', 'page')
    const panel = await host.mount('panel', 'panel')
    const playing: (string | null)[] = []
    for (const use of [() => page.pointer('Pad', { kind: 'move', x: 1, y: 1 }), () => page.press('Mix'), () => panel.change('Loud', true), () => panel.submit('Name'), () => page.pointer('Pad', { kind: 'down', x: 1, y: 1 })]) {
      await use()
      playing.push(host.player.song)
    }
    expect(playing).toEqual(['s1', 's2', 's3', 's4', 's6'])
    expect(refused).toEqual(['s5'])
  })

  // An overlay's control is a press as a page's is; a status item's press is its pill's, the action it names carried
  // out (drawn/StatusItems.tsx), which the mock could not press before API 0.1.18.
  it('a use client code hears is a press on an overlay too, and a status item is pressed as its pill', async () => {
    host = createMockHost({ side: 'client', player: { queue: [song('s1')], playing: true, library: [song('s2'), song('s3')] } })
    client.ui.overlays.register('overlay', () => <Button title="Again" onPress={() => client.player.playSongs(['s2'])} />)
    client.ui.status.register('status', () => ({ text: 'Mix', action: { type: 'play', what: { songIds: ['s3'] } } }))
    const overlay = await host.mount('overlay', 'overlay')
    const status = await host.mount('status', 'status')
    await overlay.press('Again')
    expect(host.player.song).toBe('s2')
    expect(await status.press('Mix')).toEqual({ type: 'play', what: { songIds: ['s3'] } })
    expect(host.player.song).toBe('s3')
  })
})

// A person runs a command from a menu, the palette or a key too, with nothing pressed on a page before it.
describe('a question that a command the test ran by itself answered', () => {
  it.each<[string, Action]>([
    ['a pick', { type: 'pick', command: 'save', title: 'Which list?', items: [{ id: 'l1', title: 'Late' }] }],
    ['an input', { type: 'input', command: 'save', title: 'Name' }],
    ['a confirm whose yes runs a command', { type: 'confirm', title: 'Save it?', action: { type: 'invoke', command: 'save' } }],
  ])('%s is shown until the person closes it, or its command runs', async (_name, question) => {
    host = createMockHost({ side: 'server', manifest: { contributes: { commands: [{ id: 'ask', title: 'Ask' }, { id: 'save', title: 'Save' }] } } })
    server.commands.register('ask', async () => ({ action: question }))
    server.commands.register('save', async () => undefined)
    await host.run('ask')
    await host.dismiss()
    await expect(host.dismiss()).rejects.toThrow('No question is shown')
    await host.run('ask')
    await host.run('save')
    await expect(host.dismiss()).rejects.toThrow('No question is shown')
  })
})
