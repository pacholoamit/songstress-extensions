import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { handledOf, withValue } from './actions'
import { UI_CAPS as CAPS } from './caps'
import { controlValue, readUpdate } from './protocol'
import { spriteRuns } from './sprite'
import { readAction, readOverlay, readPanel, readScreen, readStatus } from './tree'
import type { AssetSize } from './types'

/** The trees every reader is held to: one of each screen and a panel, every
 * kind of node and action in them, written and typed in the SDK
 * (src/test/uiTrees.ts) and read here in place, as the Go server's reader
 * reads them. */
const GOLDEN = JSON.parse(
  readFileSync(new URL('../../testdata/ui-trees.json', import.meta.url), 'utf8'),
) as { screens: Record<string, unknown>; panel: unknown; status: unknown }

describe('an extension’s tree, as an app reads it', () => {
  it.each(Object.entries(GOLDEN.screens))('keeps the SDK’s %s whole', (_name, screen) => {
    expect(readScreen(JSON.parse(JSON.stringify(screen)))).toEqual({ ok: true, tree: screen })
  })

  it('keeps a status item whole, and reads one with nothing to show as none', () => {
    expect(readStatus(GOLDEN.status)).toEqual(GOLDEN.status)
    expect(readStatus(null)).toBeNull()
    expect(readStatus({ tone: 'success', tooltip: 'Nothing else' })).toBeNull()
    expect(readStatus({ text: 'A status that says far too much for a player', progress: 7 })).toEqual({
      text: 'A status that says far t',
      progress: 1,
    })
  })

  it('keeps a panel whole, and reads none as nothing to show', () => {
    expect(readPanel(GOLDEN.panel)).toEqual({ ok: true, tree: GOLDEN.panel })
    expect(readPanel(null)).toEqual({ ok: true, tree: null })
    expect(readPanel({ children: [] })).toEqual({ ok: true, tree: null })
    expect(readPanel('<b>hi</b>')).toEqual({ ok: true, tree: null })
  })

  it('draws what it does not know as a node of its own, and the rest beside it', () => {
    const read = readScreen({
      type: 'detail',
      children: [{ type: 'hologram', depth: 3 }, { type: 'text', text: 'Still here' }, { nothing: true }],
    })
    expect(read).toEqual({
      ok: true,
      tree: { type: 'detail', children: [{ type: 'unknown', name: 'hologram' }, { type: 'text', text: 'Still here' }] },
    })
    expect(readScreen({ type: 'carousel' })).toEqual({ ok: true, tree: { type: 'unknown', name: 'carousel' } })
  })

  it('takes a type for a name, never for a property of its own', () => {
    const read = readScreen({ type: 'detail', children: [{ type: 'constructor' }, { type: '__proto__' }, { type: 'toString' }] })
    expect(read.ok && read.tree.type === 'detail' && read.tree.children.map((child) => child.type)).toEqual(['unknown', 'unknown', 'unknown'])
    expect(readScreen({ type: 'hasOwnProperty' })).toEqual({ ok: true, tree: { type: 'unknown', name: 'hasOwnProperty' } })
  })

  it('leaves out what an extension may not say', () => {
    const read = readScreen({
      type: 'detail',
      children: [
        { type: 'text', text: 'Plain', color: '#ff00ff', fontSize: 40, onPress: 'alert(1)', style: 'giant', tone: 'neon' },
        { type: 'image', source: { url: 'file:///etc/passwd' }, description: 'x' },
        { type: 'image', source: { url: 'javascript:alert(1)' }, description: 'x' },
        { type: 'button', title: 'Open', action: { type: 'openUrl', url: 'songstress://settings' } },
        { type: 'button', title: 'Run', action: { type: 'eval', code: '1' } },
        { type: 'button', title: 'Fine', action: { type: 'openUrl', url: 'http://nas.local:8080/x' } },
      ],
    })
    expect(read).toEqual({
      ok: true,
      tree: {
        type: 'detail',
        children: [
          { type: 'text', text: 'Plain' },
          { type: 'button', title: 'Fine', action: { type: 'openUrl', url: 'http://nas.local:8080/x' } },
        ],
      },
    })
  })

  it('keeps the signature the server gave a picture on the web, and nothing else of it', () => {
    const read = readScreen({
      type: 'detail',
      children: [
        { type: 'image', source: { url: 'https://pics.example/a.png', sig: 'c2lnbmVk', width: 9 }, description: 'A' },
        { type: 'image', source: { url: 'https://pics.example/b.png' }, description: 'B' },
      ],
    })
    expect(read.ok && read.tree.type === 'detail' && read.tree.children).toEqual([
      { type: 'image', source: { url: 'https://pics.example/a.png', sig: 'c2lnbmVk' }, description: 'A' },
      { type: 'image', source: { url: 'https://pics.example/b.png' }, description: 'B' },
    ])
  })

  it('reads what is not a tree as unreadable', () => {
    for (const value of [null, undefined, 4, 'list', [], {}, { type: 7 }, { type: 'form', sections: [] }]) {
      expect(readScreen(value)).toEqual({ ok: false, reason: 'unreadable' })
    }
  })

  it('clips text, and holds a value inside its field’s own range', () => {
    const long = 'é'.repeat(5000)
    const read = readScreen({
      type: 'form',
      sections: [{ fields: [{ type: 'slider', name: 'n', label: long, value: 99, minimum: 0, maximum: 10 }, { type: 'picker', name: 'p', label: 'P', value: 'gone', options: [{ value: 'a', title: 'A' }] }] }],
      submit: { title: 'Go', command: 'go' },
    })
    expect(read.ok && read.tree.type === 'form' && read.tree.sections[0]?.fields).toEqual([
      { type: 'slider', name: 'n', label: 'é'.repeat(CAPS.title), value: 10, minimum: 0, maximum: 10 },
      { type: 'picker', name: 'p', label: 'P', options: [{ value: 'a', title: 'A' }] },
    ])
  })
})

describe('the caps on a tree', () => {
  const text = { type: 'text', text: 'x' }
  /** Blocks nested `levels` deep. */
  const nested = (levels: number): unknown => (levels === 0 ? text : { type: 'stack', children: [nested(levels - 1)] })

  it('draws a tree at a cap and refuses one over it', () => {
    const rows = (count: number) => ({ type: 'list', sections: [{ items: Array.from({ length: count }, (_, i) => ({ type: 'row', id: `r${i}`, title: 'Row' })) }] })
    expect(readScreen(rows(CAPS.items)).ok).toBe(true)
    expect(readScreen(rows(CAPS.items + 1))).toEqual({ ok: false, reason: 'too-large' })
  })

  it('refuses blocks nested too deep', () => {
    expect(readScreen({ type: 'detail', children: [nested(CAPS.depth - 2)] }).ok).toBe(true)
    expect(readScreen({ type: 'detail', children: [nested(CAPS.depth)] })).toEqual({ ok: false, reason: 'too-large' })
  })

  it('refuses more nodes than a page holds, however they are spread', () => {
    const section = { type: 'section', children: Array.from({ length: CAPS.items }, () => text) }
    const many = { type: 'detail', children: Array.from({ length: Math.ceil(CAPS.nodes / CAPS.items) + 1 }, () => section) }
    expect(readScreen(many)).toEqual({ ok: false, reason: 'too-large' })
    expect(readPanel(many)).toEqual({ ok: false, reason: 'too-large' })
  })

  it('refuses a form with more fields than the cap across its sections', () => {
    const fields = Array.from({ length: CAPS.fields }, (_, i) => ({ type: 'switch', name: `f${i}`, label: 'F' }))
    const form = (sections: number) => ({ type: 'form', sections: Array.from({ length: sections }, () => ({ fields })), submit: { title: 'Go', command: 'go' } })
    expect(readScreen(form(1)).ok).toBe(true)
    expect(readScreen(form(2))).toEqual({ ok: false, reason: 'too-large' })
  })

  it('lets a question lead to one more question, and no further', () => {
    const ask = (action: unknown) => ({ type: 'confirm', title: 'Sure?', action })
    const button = (action: unknown) => ({ type: 'detail', children: [{ type: 'button', title: 'Go', action }] })
    const done = { type: 'refresh' }
    const read = (action: unknown) => {
      const result = readScreen(button(action))
      return result.ok && result.tree.type === 'detail' ? result.tree.children.length : -1
    }
    expect(read(ask(ask(done)))).toBe(1)
    expect(read(ask(ask(ask(done))))).toBe(0)
  })
})

/** A file of testdata/ui-v3/, as src/test/uiTreesV3.ts writes it. */
interface V3File {
  kind?: 'page' | 'panel' | 'overlay' | 'status'
  readers: ('apps' | 'server')[]
  assets?: AssetSize[]
  trees?: unknown[]
  cases?: { name: string; kind?: V3File['kind']; assets?: AssetSize[]; tree: unknown; apps: unknown; server: unknown }[]
}

const V3_DIR = new URL('../../testdata/ui-v3/', import.meta.url)
const v3 = (name: string) => JSON.parse(readFileSync(new URL(name, V3_DIR), 'utf8')) as V3File
const V3_TREES = readdirSync(V3_DIR).filter((name) => name !== 'refused.json')

/** The reader of a tree of `kind`, as an app reads it. */
const readOf = (kind: V3File['kind']) => (kind === 'panel' ? readPanel : kind === 'overlay' ? readOverlay : readScreen)

describe('vocabulary 3, as an app reads it', () => {
  it.each(V3_TREES)('keeps every tree of ui-v3/%s whole', (name) => {
    const file = v3(name)
    expect(file.readers).toContain('apps')
    for (const tree of file.trees ?? []) {
      const copy = JSON.parse(JSON.stringify(tree))
      if (file.kind === 'status') expect(readStatus(copy, file.assets)).toEqual(tree)
      else expect(readOf(file.kind)(copy, file.assets)).toEqual({ ok: true, tree })
    }
  })

  it.each((v3('refused.json').cases ?? []).map((each) => [each.name, each] as const))('keeps of %s what an app keeps', (_name, each) => {
    const read = readOf(each.kind)(JSON.parse(JSON.stringify(each.tree)), each.assets)
    expect(read).toEqual(typeof each.apps === 'string' ? { ok: false, reason: each.apps } : { ok: true, tree: each.apps })
  })

  it('leaves out a sprite whose frames do not fit its image, when it knows the image', () => {
    const sprite = { type: 'sprite', source: { asset: 'assets/pet.webp' }, frameWidth: 192, frameHeight: 208, frames: 9 }
    const page = { type: 'detail', children: [sprite] }
    expect(readScreen(page)).toEqual({ ok: true, tree: page })
    expect(readScreen(page, [{ path: 'assets/pet.webp', width: 1536, height: 1872 }])).toEqual({ ok: true, tree: { type: 'detail', children: [] } })
  })

  it('counts a function inside a question as one of the tree’s handlers', () => {
    const asked = { type: 'confirm', title: 'Sure?', action: { $handler: 2 } }
    expect(handledOf(asked)).toEqual(asked)
    expect(handledOf({ type: 'confirm', title: 'Sure?', action: { type: 'confirm', title: 'Really?', action: { $handler: 2 } } })).toEqual({
      type: 'confirm',
      title: 'Sure?',
      action: { type: 'confirm', title: 'Really?', action: { $handler: 2 } },
    })
    expect(handledOf({ $handler: 0 })).toBeNull()
    expect(handledOf({ $handler: '3' })).toBeNull()
    expect(handledOf({ $handler: 3, type: 'toast', message: 'Not this' })).toEqual({ $handler: 3 })
    const buttons = Array.from({ length: CAPS.handlers + 1 }, (_, at) => ({ type: 'button', title: 'Go', action: at === 0 ? asked : { $handler: at + 2 } }))
    const page = { type: 'detail', children: [{ type: 'section', children: buttons.slice(0, 200) }, { type: 'section', children: buttons.slice(200) }] }
    expect(readScreen(page)).toEqual({ ok: false, reason: 'too-large' })
  })

  it('opens the extension’s own place in Settings, Privacy or Manage, and nothing else of Songstress’s by that key (API 0.1.17, Privacy from 0.1.18)', () => {
    expect(readAction({ type: 'navigate', to: { extension: 'settings' } })).toEqual({ type: 'navigate', to: { extension: 'settings' } })
    expect(readAction({ type: 'navigate', to: { extension: 'privacy' } })).toEqual({ type: 'navigate', to: { extension: 'privacy' } })
    expect(readAction({ type: 'navigate', to: { extension: 'manage', page: 'stats' } })).toEqual({ type: 'navigate', to: { extension: 'manage' } })
    expect(readAction({ type: 'navigate', to: { extension: 'users' } })).toBeNull()
    expect(readAction({ type: 'navigate', to: { extension: 'other.extension' } })).toBeNull()
    expect(readAction({ type: 'navigate', to: { extension: 'users', page: 'stats' } })).toEqual({ type: 'navigate', to: { page: 'stats' } })
  })

  it('opens Songstress’s own page of an album, an artist or a playlist a source finds (API 0.1.18)', () => {
    const to = (more: object) => readAction({ type: 'navigate', to: { catalog: 'album', source: 'tunes', id: 'tl-1', ...more } })
    for (const catalog of ['album', 'artist', 'playlist']) {
      expect(to({ catalog })).toEqual({ type: 'navigate', to: { catalog, source: 'tunes', id: 'tl-1' } })
    }
    expect(to({ library: 'album', url: 'https://elsewhere.example' })).toEqual({ type: 'navigate', to: { catalog: 'album', source: 'tunes', id: 'tl-1' } })
    // A song has no page of its own there, and a tap needs both the source and the id.
    for (const unread of [{ catalog: 'song' }, { catalog: 'track' }, { source: '' }, { source: undefined }, { id: '' }, { id: 7 }]) {
      expect(to(unread)).toBeNull()
    }
  })

  it('reads a status item’s handler, and no handler where only an action may stand', () => {
    expect(readStatus({ text: 'Live', action: { $handler: 9 } })).toEqual({ text: 'Live', action: { $handler: 9 } })
    expect(readAction({ $handler: 9 })).toBeNull()
  })
})

describe('a control’s value on the server', () => {
  it('joins the value into an invoke, and into the invoke a question leads to', () => {
    expect(withValue({ type: 'invoke', command: 'set', input: { key: 'loud' } }, true)).toEqual({ type: 'invoke', command: 'set', input: { key: 'loud', value: true } })
    expect(withValue({ type: 'invoke', command: 'set', input: { value: 'old' } }, 'new')).toEqual({ type: 'invoke', command: 'set', input: { value: 'new' } })
    expect(withValue({ type: 'invoke', command: 'set', input: 'name' }, 'Reyna')).toEqual({ type: 'invoke', command: 'set', input: { value: 'Reyna' } })
    expect(withValue({ type: 'invoke', command: 'set' }, 3)).toEqual({ type: 'invoke', command: 'set', input: { value: 3 } })
    expect(withValue({ type: 'confirm', title: 'Sure?', action: { type: 'invoke', command: 'off' } }, false)).toEqual({
      type: 'confirm',
      title: 'Sure?',
      action: { type: 'invoke', command: 'off', input: { value: false } },
    })
    expect(withValue({ type: 'toast', message: 'Saved' }, 'x')).toEqual({ type: 'toast', message: 'Saved' })
  })
})

describe('a mount’s answers and pushes', () => {
  it('reads each kind, and an older bundle’s tree as plain', () => {
    expect(readUpdate({ $mount: 1, n: 2, ack: 1, tree: '{}' })).toEqual({ kind: 'render', n: 2, ack: 1, tree: '{}' })
    expect(readUpdate({ $mount: 1, mount: 'page:recent#1', ack: 4 })).toEqual({ kind: 'ack', mount: 'page:recent#1', ack: 4 })
    expect(readUpdate({ $mount: 1, error: { message: 'x'.repeat(3000), stack: 7 } })).toEqual({ kind: 'error', error: { message: 'x'.repeat(CAPS.text) } })
    expect(readUpdate({ $mount: 1, handled: true, action: { type: 'toast', message: 'Hi' } })).toEqual({ kind: 'handled', handled: true, action: { type: 'toast', message: 'Hi' } })
    expect(readUpdate({ $mount: 1, handled: false })).toEqual({ kind: 'handled', handled: false, action: null })
    expect(readUpdate({ $mount: 1, gone: true })).toEqual({ kind: 'gone' })
    expect(readUpdate({ $mount: 1 })).toEqual({ kind: 'done' })
    const tree = { type: 'list', sections: [] }
    expect(readUpdate(tree)).toEqual({ kind: 'plain', value: tree })
    expect(readUpdate(null)).toEqual({ kind: 'plain', value: null })
  })

  it('refuses a count that is no whole number, a mount id that is none, and a tree too long to read', () => {
    for (const value of [
      { $mount: 1, n: 0, ack: 0, tree: '{}' },
      { $mount: 1, n: 1.5, ack: 0, tree: '{}' },
      { $mount: 1, n: 1, ack: -1, tree: '{}' },
      { $mount: 1, n: 1, ack: 0, tree: {} },
      { $mount: 1, ack: '2' },
      { $mount: 1, mount: 'x'.repeat(81), ack: 1 },
      { $mount: 1, mount: 7, ack: 1 },
    ]) {
      expect(readUpdate(value)).toEqual({ kind: 'refused', reason: 'unreadable' })
    }
    expect(readUpdate({ $mount: 1, n: 1, ack: 0, tree: ' '.repeat(CAPS.bytes + 1) })).toEqual({ kind: 'refused', reason: 'too-large' })
  })

  it('shows what the person did until the mount has handled it', () => {
    expect(controlValue(undefined, 'ab', 0, 0)).toBe('ab')
    expect(controlValue('abc', 'ab', 3, 2)).toBe('abc')
    expect(controlValue('abc', 'ab', 3, 3)).toBe('ab')
    expect(controlValue(false, true, 1, 0)).toBe(false)
  })
})

describe('a sprite’s timing', () => {
  const sprite = { type: 'sprite' as const, source: { asset: 'a.png' }, frameWidth: 10, frameHeight: 20, frames: 4 }

  it('plays its row at its rate, then what follows at its own or the sprite’s', () => {
    expect(spriteRuns({ ...sprite, rate: 10, loop: false, then: { row: 2, frames: 2 } }, { width: 40, height: 60 })).toEqual({
      first: { columns: 4, rows: 3, row: 0, frames: 4, durationMs: 400, loop: false },
      then: { columns: 4, rows: 3, row: 2, frames: 2, durationMs: 200, loop: true },
    })
    expect(spriteRuns(sprite, { width: 40, height: 20 })?.first.durationMs).toBe(500)
  })

  it('does not fit an image narrower than its frames, or shorter than its rows', () => {
    expect(spriteRuns(sprite, { width: 39, height: 20 })).toBeNull()
    expect(spriteRuns({ ...sprite, row: 1 }, { width: 40, height: 39 })).toBeNull()
    expect(spriteRuns({ ...sprite, then: { row: 3, frames: 1 } }, { width: 40, height: 60 })).toBeNull()
  })
})
