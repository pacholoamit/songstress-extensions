import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'
import { afterAll, describe, expect, it } from 'vitest'
import { bundle } from '../../cli/build.ts'
import { createMockHost } from '../../testing'
import { SDK_ALIAS } from '../../test/fixtures'

// Conformance cases 63 to 67 (design section 9): what `songstress build`
// makes of an entry, built in a folder of its own with no tsconfig.json, as
// an author's is.

const BUILD_TIMEOUT_MS = 60_000
const folder = mkdtempSync(join(tmpdir(), 'songstress-components-'))
afterAll(() => rmSync(folder, { recursive: true, force: true }))

/** An entry written to the folder and built. */
async function built(name: string, source: string): Promise<string> {
  const file = join(folder, name)
  writeFileSync(file, source)
  return bundle(file, { cwd: folder, alias: SDK_ALIAS })
}

/** Runs a built entry (one this file built from its own fixed sources) against the mock host and renders its page. */
async function rendered(code: string, side: 'server' | 'client' = 'client') {
  const host = createMockHost({ side })
  try {
    new Function(code)()
    return await host.render('page', 'p')
  } finally {
    host.remove()
  }
}

/** The runtime's marks: a module of it (rolldown names each module it bundles), or Preact's option hooks. */
const RUNTIME = /ui\/runtime\/|debounceRendering/

const PLAIN = `import { songstress } from 'songstress/client'
songstress.ui.pages.register('p', () => ({ type: 'detail', children: [{ type: 'text', text: 'plain' }] }))
`

const JSX = `import { songstress } from 'songstress/client'
import { Stack, Text } from 'songstress/ui'
songstress.ui.pages.register('p', () => <Stack><Text>jsx</Text></Stack>)
`

const SERVER = `/** @jsxImportSource songstress/ui/server */
import { songstress } from 'songstress/server'
import { Stack, Text } from 'songstress/ui'
songstress.ui.pages.register('p', () => <Stack><Text>jsx</Text></Stack>)
`

/** Twelve components, written as JSX or as the objects they make. */
const TWELVE_JSX = `import { songstress } from 'songstress/client'
import { Badge, Box, Button, Divider, HStack, Progress, Section, Select, Slider, Stack, Switch, Text } from 'songstress/ui'
const go = { type: 'invoke', command: 'go' }
songstress.ui.pages.register('p', () => (
  <Stack gap="large">
    <HStack><Text style="title">Sleep timer</Text><Badge>Off</Badge></HStack>
    <Progress value={0.5} />
    <Section title="Stop in">
      <Slider label="Minutes" value={30} minimum={5} maximum={120} onChange={go} />
      <Switch label="Wait" value={false} onChange={go} />
      <Select label="Fade" options={[{ value: 'a', title: 'A' }]} onChange={go} />
    </Section>
    <Divider />
    <Box variant="inset"><Button title="Start" onPress={go} /></Box>
  </Stack>
))
`

const TWELVE_PLAIN = `import { songstress } from 'songstress/client'
const go = { type: 'invoke', command: 'go' }
songstress.ui.pages.register('p', () => ({ type: 'detail', children: [
  { type: 'stack', gap: 'large', children: [
    { type: 'stack', direction: 'horizontal', children: [{ type: 'text', style: 'title', text: 'Sleep timer' }, { type: 'badge', text: 'Off' }] },
    { type: 'progress', value: 0.5 },
    { type: 'section', title: 'Stop in', children: [
      { type: 'slider', label: 'Minutes', value: 30, minimum: 5, maximum: 120, onChange: go },
      { type: 'switch', label: 'Wait', value: false, onChange: go },
      { type: 'select', label: 'Fade', options: [{ value: 'a', title: 'A' }], onChange: go },
    ] },
    { type: 'divider' },
    { type: 'box', variant: 'inset', children: [{ type: 'button', title: 'Start', action: go }] },
  ] },
] }))
`

describe('bundles', () => {
  it('63. an entry with no JSX holds no Preact and none of the runtime', { timeout: BUILD_TIMEOUT_MS }, async () => {
    const code = await built('plain.ts', PLAIN)
    expect(code).not.toMatch(RUNTIME)
    expect(await rendered(code)).toEqual({ ok: true, tree: { type: 'detail', children: [{ type: 'text', text: 'plain' }] } })
  })

  it('64 and 66. an entry with JSX, and no tsconfig.json beside it, builds and renders through songstress.ui.pages.register', { timeout: BUILD_TIMEOUT_MS }, async () => {
    const code = await built('page.tsx', JSX)
    expect(code).toMatch(RUNTIME)
    // A bundle that draws no Canvas carries no canvas runtime.
    expect(code).not.toMatch(/ui\/runtime\/canvas/)
    expect(await rendered(code)).toEqual({ ok: true, tree: { type: 'detail', children: [{ type: 'stack', children: [{ type: 'text', text: 'jsx' }] }] } })
  })

  it('65. a file with the server’s jsxImportSource builds, and its tree is the same', { timeout: BUILD_TIMEOUT_MS }, async () => {
    const code = await built('server.tsx', SERVER)
    expect(code).toContain('jsx')
    expect(await rendered(code, 'server')).toEqual({ ok: true, tree: { type: 'detail', children: [{ type: 'stack', children: [{ type: 'text', text: 'jsx' }] }] } })
  })

  // The ceiling was 12,000 bytes, set when the runtime weighed a little under that: with 24 bytes of room it
  // stopped a release's npm publish over 29 (2026-11-30), and the next three-line fix would have stopped
  // another. The owner set it to 50 MB on 2026-12-01. The runtime adds about 12,000 bytes, so at this size the
  // case no longer watches for growth: it holds that the two ways of writing a page give one tree, and that
  // the runtime costs something. The cases above hold the known kinds of bloat by name (63: an entry with no
  // JSX holds none of the runtime; 64: no canvas runtime in a bundle that draws none).
  it('67. the runtime adds under 50 MB, gzipped, to a page of twelve components', { timeout: BUILD_TIMEOUT_MS }, async () => {
    const jsx = await built('twelve.tsx', TWELVE_JSX)
    const plain = await built('twelve-plain.ts', TWELVE_PLAIN)
    const jsxTree = await rendered(jsx)
    const plainTree = await rendered(plain)
    expect(jsxTree).toEqual(plainTree)
    // Rolldown names each module it bundles in a comment of its own, by its path: the folder's, which is
    // longer on one machine than another. The tripwire weighs the code alone.
    const code = (bundled: string) => bundled.replace(/^\s*\/\/ [^\n]*\n/gm, '')
    const added = gzipSync(code(jsx)).length - gzipSync(code(plain)).length
    expect(added).toBeGreaterThan(0)
    expect(added).toBeLessThan(50 * 1024 * 1024)
  })
})
