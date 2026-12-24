// The golden fixtures of API 0.1.13's surfaces (testdata/surfaces/), which
// the apps and the server test against, written from typed values here:
//
//   contributions.json  two extensions as GET /contributions answers them,
//                       with each app's sidebar entries for them, in order
//   state.json          states each layer of an app reads, and their merge
//   patches.json        an in-app view's patches, kept or refused
//   markup.json         a view's markup, with what the app keeps and takes out
//   caps.json           SURFACE_CAPS and VIEW_CAPS, which the server's and the
//                       frame's own constants are held to
//
// `pnpm --dir packages/extensions ui-trees:record` writes them; uiTrees.test.ts
// fails a stale one, and surfaces.test.ts holds this package's readers to them.

import { fileURLToPath } from 'node:url'
import type { ClientInfo } from '../api/index'
import { SURFACE_CAPS, type SurfaceDeclared, type SurfaceState } from '../ui/surface'
import { VIEW_CAPS, type ViewPatchOp } from '../ui/viewContract'

export const SURFACES_DIR = fileURLToPath(new URL('../../testdata/surfaces/', import.meta.url))

const NOTE = 'Written by "pnpm --dir packages/extensions ui-trees:record" from src/test/surfaces.ts. Never edit it by hand.'

const PET_ATLAS = { path: 'assets/pet.webp', sha256: 'a'.repeat(64), width: 1536, height: 1872 }

/** Two extensions as the server's contributions answer lists them for one member. */
const contributions = [
  {
    id: 'acme.pet',
    name: 'Pet',
    version: '1.0.0',
    platforms: ['web', 'desktop', 'ios', 'android'],
    commands: [
      { id: 'sync', title: 'Sync now', run: 'server' },
      { id: 'feed', title: 'Feed', run: 'client' },
    ],
    menus: { sidebar: [{ command: 'feed' }], 'overlay/menu': [{ command: 'feed', when: "overlay == 'pet'" }] },
    pages: [
      { id: 'den', title: 'Den', render: 'server', sidebar: true },
      { id: 'tricks', title: 'Tricks', render: 'client', sidebar: true },
    ],
    panels: [],
    status: [{ id: 'mood', title: 'Mood', render: 'client' }],
    views: [
      { id: 'scope', title: 'Scope', sidebar: true, inApp: true, sha256: 'b'.repeat(64), grants: ['listening.read'] },
      { id: 'wall', title: 'Wall', sidebar: true },
    ],
    client: { sha256: 'c'.repeat(64), hooks: ['onTrackChange'], grants: ['listening.read'] },
    assets: [PET_ATLAS],
    sidebar: [
      { id: 'den', title: 'Den', page: 'den', order: 2 },
      { id: 'inbox', title: 'Inbox', icon: 'inbox', command: 'sync', order: 1, when: 'ctx.awake' },
      { id: 'scope', title: 'Scope', view: 'scope' },
    ],
    overlays: [{ id: 'pet', title: 'Prince', render: 'client', size: { width: 160, height: 160 }, anchor: 'bottom-end', when: '!ctx.asleep' }],
    contextKeys: [
      { key: 'awake', type: 'boolean', default: false },
      { key: 'asleep', type: 'boolean' },
    ],
    state: { badges: { inbox: 3, den: 'dot' }, context: { awake: true }, status: {}, overlays: {} },
  },
  {
    id: 'acme.zed',
    name: 'Zed',
    version: '2.0.0',
    platforms: ['web', 'desktop'],
    commands: [],
    menus: {},
    pages: [{ id: 'home', title: 'Home', render: 'server', sidebar: true, when: 'admin' }],
    panels: [],
    status: [],
    views: [],
  },
]

const web: ClientInfo = { platform: 'web', ui: 3, capabilities: { clientCode: true, views: true, canvas: true, overlays: true, inAppViews: true, redraws: true } }
const iphone: ClientInfo = { platform: 'ios', ui: 3, capabilities: { clientCode: true, views: true, canvas: false, overlays: false, inAppViews: false, redraws: true } }

/** One sidebar entry as an app shows it. `opens` says where a view opens. */
interface Entry {
  extension: string
  kind: 'page' | 'view' | 'command'
  target: string
  title: string
  icon?: string
  opens?: 'app' | 'browser'
  badge?: number | 'dot'
}

const empty: SurfaceState = { badges: {}, context: {}, status: {}, overlays: {} }

const petEntries: Entry[] = [
  { extension: 'acme.pet', kind: 'command', target: 'sync', title: 'Inbox', icon: 'inbox', badge: 3 },
  { extension: 'acme.pet', kind: 'page', target: 'den', title: 'Den', badge: 'dot' },
  { extension: 'acme.pet', kind: 'view', target: 'scope', title: 'Scope', opens: 'app' },
  { extension: 'acme.pet', kind: 'page', target: 'tricks', title: 'Tricks' },
  { extension: 'acme.pet', kind: 'view', target: 'wall', title: 'Wall', opens: 'browser' },
]

/** The sidebar, as `sidebarEntries` answers for one app: explicit entries in
 * `order`, then the legacy ones whose target no explicit entry has, five an
 * extension in all; extensions by name; a view where it opens; a badge on a
 * declared entry. `device` is the state client code set on this device. */
const sidebarCases = [
  {
    name: 'the web, as the admin',
    client: web,
    place: { admin: true, playing: false },
    device: empty,
    entries: [...petEntries, { extension: 'acme.zed', kind: 'page', target: 'home', title: 'Home' }],
  },
  {
    name: 'an iPhone, as a member: views in the browser, Zed not made for it',
    client: iphone,
    place: { admin: false, playing: false },
    device: empty,
    entries: petEntries.map((entry) => (entry.opens ? { ...entry, opens: 'browser' } : entry)),
  },
  {
    name: 'the web, as a member, with client code having put the pet to sleep on this device',
    client: web,
    place: { admin: false, playing: false },
    device: { ...empty, context: { awake: false } },
    entries: [
      ...petEntries.slice(1),
      { extension: 'acme.pet', kind: 'command', target: 'feed', title: 'Feed' },
    ],
  },
]

// ── state.json ───────────────────────────────────────────────────────────────

const declared: SurfaceDeclared = {
  sidebar: ['inbox', 'den'],
  context: [
    { key: 'awake', type: 'boolean' },
    { key: 'minutes', type: 'number' },
    { key: 'mood', type: 'string' },
  ],
  status: ['mood'],
  overlays: ['pet'],
  assets: [{ path: PET_ATLAS.path, width: PET_ATLAS.width, height: PET_ATLAS.height }],
}

const SPRITE = { type: 'sprite', source: { asset: 'assets/pet.webp' }, frameWidth: 192, frameHeight: 208, frames: 6, durations: [280, 110, 110, 140, 140, 320] }

const stateCases: { name: string; value: unknown; read: SurfaceState }[] = [
  {
    name: 'every part, kept',
    value: {
      badges: { inbox: 12, den: 'dot' },
      context: { awake: true, minutes: 12.5, mood: 'calm' },
      status: { mood: { text: 'Asleep', icon: 'moon', sprite: SPRITE } },
      overlays: { pet: false },
    },
    read: {
      badges: { inbox: 12, den: 'dot' },
      context: { awake: true, minutes: 12.5, mood: 'calm' },
      status: { mood: { text: 'Asleep', icon: 'moon', sprite: SPRITE } as never },
      overlays: { pet: false },
    },
  },
  {
    name: 'what no extension declares, and values of the wrong kind, left out',
    value: {
      badges: { inbox: 0, den: 10000, other: 2, constructor: 1 },
      context: { awake: 'yes', minutes: 'twelve', mood: 'x'.repeat(SURFACE_CAPS.contextText + 1), other: true },
      status: { mood: { tone: 'info' }, other: { text: 'Hi' } },
      overlays: { pet: 'no', other: true },
      extra: { anything: 1 },
    },
    read: empty,
  },
  {
    name: 'a status item set from code that is over its cap, handed already parsed',
    value: { status: { mood: { text: 'Asleep', tooltip: 'x'.repeat(SURFACE_CAPS.statusBytes) } } },
    read: empty,
  },
  { name: 'a text over the cap', value: JSON.stringify({ badges: { inbox: 1 }, pad: 'x'.repeat(SURFACE_CAPS.bytes) }), read: empty },
  { name: 'a text that is no JSON', value: '{"badges":', read: empty },
  { name: 'nothing', value: null, read: empty },
]

/** Every member's, the member's, then this device's: the later stands over the earlier, key by key. */
const mergeCase = {
  layers: [
    { ...empty, badges: { inbox: 1, den: 'dot' }, context: { mood: 'calm' } },
    { ...empty, badges: { inbox: 4 }, overlays: { pet: false } },
    { ...empty, context: { mood: 'away', awake: true }, overlays: { pet: true } },
  ],
  merged: { badges: { inbox: 4, den: 'dot' }, context: { mood: 'away', awake: true }, status: {}, overlays: { pet: true } },
}

// ── patches.json ─────────────────────────────────────────────────────────────

/** A change of each field, every one kept as it was posted. */
const EACH_FIELD: ViewPatchOp[] = [
  ['count', 'text', '3 plays'],
  ['panel', 'class', 'open wide'],
  ['help', 'hidden', true],
  ['volume', 'value', 0.5],
  ['loud', 'value', true],
  ['name', 'value', 'Prince'],
  ['art', 'image', { cover: 'album', id: '4uLU6hMCjMI75M1A2tKUQC' }],
  ['pet', 'image', { asset: 'assets/pet.webp' }],
  ['art', 'image', null],
]

const patchCases: { name: string; patch: unknown; ops: ViewPatchOp[] | null }[] = [
  { name: 'each field', patch: { t: 'patch', ops: EACH_FIELD }, ops: EACH_FIELD },
  { name: 'a field no patch has', patch: { t: 'patch', ops: [['link', 'href', 'https://example.com']] }, ops: null },
  { name: 'an attribute by another name', patch: { t: 'patch', ops: [['art', 'src', 'https://example.com/a.png']] }, ops: null },
  { name: 'a picture by its address', patch: { t: 'patch', ops: [['art', 'image', { url: 'https://example.com/a.png' }]] }, ops: null },
  { name: 'a cover of no kind of the library', patch: { t: 'patch', ops: [['art', 'image', { cover: 'coverArt', id: 'https://example.com/a.png' }]] }, ops: null },
  { name: 'a provider picture as a cover', patch: { t: 'patch', ops: [['art', 'image', { cover: 'image', id: 'https://example.com/a.png' }]] }, ops: null },
  { name: 'a cover whose id is an address', patch: { t: 'patch', ops: [['art', 'image', { cover: 'album', id: 'url:http://192.168.0.1/x?' }]] }, ops: null },
  { name: 'a picture outside the package', patch: { t: 'patch', ops: [['art', 'image', { asset: '../secret.png' }]] }, ops: null },
  { name: 'a picture with more than its source', patch: { t: 'patch', ops: [['art', 'image', { asset: 'assets/pet.webp', url: 'https://example.com' }]] }, ops: null },
  { name: 'a text over its cap', patch: { t: 'patch', ops: [['count', 'text', 'x'.repeat(VIEW_CAPS.textChars + 1)]] }, ops: null },
  { name: 'a class over its cap', patch: { t: 'patch', ops: [['panel', 'class', 'x'.repeat(VIEW_CAPS.classChars + 1)]] }, ops: null },
  { name: 'too many changes', patch: { t: 'patch', ops: Array.from({ length: VIEW_CAPS.patchOps + 1 }, () => ['count', 'hidden', false]) }, ops: null },
  {
    name: 'too much text in all',
    patch: { t: 'patch', ops: Array.from({ length: 7 }, (_, at) => [`line-${at}`, 'text', 'x'.repeat(VIEW_CAPS.textChars)]) },
    ops: null,
  },
  {
    name: 'ids and texts over the cap together, though the texts alone are under it',
    patch: { t: 'patch', ops: Array.from({ length: 7 }, (_, at) => [`row-${at}-`.padEnd(100, 'x'), 'text', 'x'.repeat(9300)]) },
    ops: null,
  },
  { name: 'a number that is none', patch: { t: 'patch', ops: [['volume', 'value', null]] }, ops: null },
  { name: 'no patch', patch: { t: 'frame', ops: [] }, ops: null },
]

// ── markup.json ──────────────────────────────────────────────────────────────

/** A view's markup, with what must stand after the app keeps what VIEW_MARKUP allows, and what must not. */
const markupCases: { name: string; html: string; kept: string[]; gone: string[] }[] = [
  {
    name: 'a view as songstress build makes it',
    html:
      '<!doctype html><html><head><style>.big{font-size:2em}</style></head><body><main id="app"><h1 id="title" class="big">Scope</h1>' +
      '<canvas id="scope" width="320" height="160"></canvas><button id="go" type="button">Go</button>' +
      '<input id="name" type="text" placeholder="Name"><img id="pet" alt="Prince" src="data:image/webp;base64,UklGRhoAAABXRUJQVlA4TA0AAAAvAAAAEAcQERGIiP4HAA=="></main>' +
      '<script type="songstress/view">self.postMessage("hi")</script><script>window.top.location = "https://example.com"</script></body></html>',
    kept: ['id="title"', 'class="big"', '<canvas', 'id="go"', 'placeholder="Name"', 'autocomplete="off"', '.big{font-size:2em}', 'data:image/webp'],
    gone: ['<script', 'postMessage', 'window.top'],
  },
  {
    name: 'hostile markup',
    html:
      '<div id="a" onclick="steal()" onmouseover="steal()">x</div><a href="javascript:steal()" ping="https://canary.example">y</a>' +
      '<link rel="dns-prefetch" href="https://canary.example"><link rel="preconnect" href="https://canary.example">' +
      '<meta http-equiv="refresh" content="0;url=https://canary.example"><base href="https://canary.example/">' +
      '<form action="https://canary.example" id="f"><input type="password" id="p"><input type="file" id="u"><input type="image" src="https://canary.example/i.png"></form>' +
      '<iframe src="https://canary.example"></iframe><object data="https://canary.example"></object><embed src="https://canary.example">' +
      '<img src="https://canary.example/a.png" srcset="https://canary.example/b.png 2x"><img src="data:image/gif;base64,R0lGODlhAQABAAAAACw=">' +
      '<svg><use href="https://canary.example/s.svg#a"></use></svg><input id="q" autofocus>',
    kept: ['id="a"', 'id="f"', 'id="q"'],
    gone: ['onclick', 'onmouseover', 'javascript:', 'ping=', '<link', '<meta', '<base', 'action=', 'type="password"', 'type="file"', 'type="image"', '<iframe', '<object', '<embed', 'canary.example', 'srcset', 'image/gif', '<svg', '<use', 'autofocus'],
  },
  {
    name: 'style that reaches out is kept as CSS: the frame’s policy loads none of it',
    html: '<style>@import url(https://canary.example/a.css); body { background: url(https://canary.example/b.png) } @font-face { font-family: x; src: url(https://canary.example/f.woff) }</style><p id="t" style="background:url(https://canary.example/c.png)">t</p>',
    kept: ['id="t"', '<style'],
    gone: ['<script'],
  },
]

/** Each file of testdata/surfaces/ by name, as the folder keeps it. */
export function surfacesFixtures(): Record<string, string> {
  const files: Record<string, unknown> = {
    'contributions.json': { note: NOTE, contributions, cases: sidebarCases },
    'state.json': { note: NOTE, declared, cases: stateCases, merge: mergeCase },
    'patches.json': { note: NOTE, cases: patchCases },
    'markup.json': { note: NOTE, cases: markupCases },
    'caps.json': { note: NOTE, surface: SURFACE_CAPS, view: VIEW_CAPS },
  }
  return Object.fromEntries(Object.entries(files).map(([name, value]) => [name, `${JSON.stringify(value, null, 2)}\n`]))
}
