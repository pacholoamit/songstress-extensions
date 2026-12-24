// The committed songstress.json, src/lessons/index.ts and lessons.json are what
// `pnpm manifest:playground` makes from the lessons' own pieces: a change to a
// lesson that forgot to run it fails here. The manifest is one a server
// installs; its listing lacks only the screenshots, which come with the
// release (official.test.ts).

import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { validateManifest } from 'songstress/manifest'
import { describe, expect, it } from 'vitest'
import { generate, ROOT } from '../scripts/manifest'

describe('the generated files', () => {
  it('are what the lessons make', async () => {
    for (const [path, text] of Object.entries(await generate())) {
      expect(readFileSync(join(ROOT, path), 'utf8'), `${path} is stale: run pnpm manifest:playground`).toBe(text)
    }
  })
})

describe('the manifest', () => {
  const manifest = JSON.parse(readFileSync(join(ROOT, 'songstress.json'), 'utf8'))

  it('is one a server installs', () => {
    expect(validateManifest(manifest, { profile: 'install' }).issues).toEqual([])
  })

  it('asks for each permission with the reason the person reads', () => {
    const reasons = JSON.parse(readFileSync(join(ROOT, 'manifest/permissions.json'), 'utf8'))
    for (const [name, asked] of Object.entries(manifest.permissions)) expect(asked).toEqual(reasons[name])
  })
})
