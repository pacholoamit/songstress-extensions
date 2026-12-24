import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { UI_CAPS_FILE, UI_TREES_FILE, uiCapsFixture, uiTreesFixture } from './test/uiTrees'
import { SURFACES_DIR, surfacesFixtures } from './test/surfaces'
import { UI_V3_DIR, uiTreesV3Fixtures } from './test/uiTreesV3'

// The Go server and the apps each read testdata/ui-trees.json and the files
// of testdata/ui-v3/ in place, and the Go server testdata/ui-caps.json
// (src/test/uiTrees.ts and uiTreesV3.ts say why). Any of them is stale when
// this package would write it differently today: then this fails, and
//
//   pnpm --dir packages/extensions ui-trees:record
//
// writes it again. Run the Go tests (apps/pocketbase) and the apps'
// (packages/app) after: each reader must keep every tree whole.

const recording = process.env.SONGSTRESS_UI_TREES_RECORD === '1'

describe('the trees every reader of declared interface is held to', () => {
  it.each([
    ['ui-trees.json', UI_TREES_FILE, uiTreesFixture],
    ['ui-caps.json', UI_CAPS_FILE, uiCapsFixture],
  ])(recording ? 'records %s' : '%s is what this package writes today', (name, file, fixture) => {
    const now = fixture()
    if (recording) writeFileSync(file, now)
    const kept = existsSync(file) ? readFileSync(file, 'utf8') : ''
    expect(kept === now, `testdata/${name} is stale: run "pnpm --dir packages/extensions ui-trees:record", then the Go and app tests.`).toBe(true)
  })

  const folders: [string, string, Record<string, string>][] = [
    ['ui-v3', UI_V3_DIR, uiTreesV3Fixtures()],
    ['surfaces', SURFACES_DIR, surfacesFixtures()],
  ]
  const each = folders.flatMap(([folder, dir, files]) => Object.keys(files).map((name) => [`${folder}/${name}`, dir, files[name] ?? ''] as const))
  it.each(each)(recording ? 'records %s' : '%s is what this package writes today', (name, dir, now) => {
    const file = join(dir, name.split('/')[1] ?? '')
    if (recording) {
      mkdirSync(dir, { recursive: true })
      writeFileSync(file, now)
    }
    const kept = existsSync(file) ? readFileSync(file, 'utf8') : ''
    expect(kept === now, `testdata/${name} is stale: run "pnpm --dir packages/extensions ui-trees:record", then the Go and app tests.`).toBe(true)
  })

  it.each(folders)('keeps no file in %s/ that this package no longer writes', (_folder, dir, files) => {
    expect(readdirSync(dir).sort()).toEqual(Object.keys(files).sort())
  })

  it('names one screen of each kind, a panel and a status item', () => {
    const { screens, panel, status } = JSON.parse(uiTreesFixture()) as {
      screens: Record<string, { type: string }>
      panel: { children: unknown[] }
      status: { text: string }
    }
    expect(Object.values(screens).map((screen) => screen.type)).toEqual(['list', 'grid', 'detail', 'form', 'tree'])
    expect(panel.children.length).toBeGreaterThan(0)
    expect(status.text).toBeTruthy()
  })
})
