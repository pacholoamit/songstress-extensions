import { validateManifest } from 'songstress/manifest'
import { expect, it } from 'vitest'
import manifest from '../songstress.json'

it('is a manifest a server installs', () => {
  expect(validateManifest(manifest, { profile: 'install' }).issues).toEqual([])
})
