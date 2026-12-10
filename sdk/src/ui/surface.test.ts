import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { mergeSurfaceState, readSurfaceState, SURFACE_CAPS, type SurfaceDeclared, type SurfaceState } from './surface'
import { isPlainPath } from '../paths'
import { KEPT_STYLES, REFUSED_STYLES } from '../test/viewStyles'
import { readViewImage, readViewPatch, VIEW_CAPS, VIEW_IMAGE, viewStyleRefused } from './viewContract'

// The SDK's readers of API 0.1.13's surfaces, held to the golden fixtures of
// testdata/surfaces/ that the apps and the server test against too.

const fixture = <T>(name: string): T => JSON.parse(readFileSync(new URL(`../../testdata/surfaces/${name}`, import.meta.url), 'utf8')) as T

describe('a surface state, as an app reads one layer', () => {
  const file = fixture<{
    declared: SurfaceDeclared
    cases: { name: string; value: unknown; read: SurfaceState }[]
    merge: { layers: SurfaceState[]; merged: SurfaceState }
  }>('state.json')

  it.each(file.cases.map((each) => [each.name, each] as const))('reads %s', (_name, each) => {
    expect(readSurfaceState(each.value, file.declared)).toEqual(each.read)
  })

  it('lays every member’s, the member’s and this device’s, the later over the earlier', () => {
    expect(mergeSurfaceState(...file.merge.layers)).toEqual(file.merge.merged)
  })

  it('reads no key an object holds by inheritance', () => {
    const declared = { ...file.declared, sidebar: ['toString', 'inbox'] }
    expect(readSurfaceState(JSON.parse('{"badges":{"__proto__":3}}'), declared).badges).toEqual({})
  })
})

describe('a patch, as the frame reads it', () => {
  const file = fixture<{ cases: { name: string; patch: unknown; ops: unknown[] | null }[] }>('patches.json')

  it.each(file.cases.map((each) => [each.name, each] as const))('reads %s', (_name, each) => {
    const read = readViewPatch(each.patch)
    expect(read.ok ? read.ops : null).toEqual(each.ops)
  })
})

describe('a view’s picture', () => {
  it('names a package image by the path the manifest’s rule calls plain, and no other', () => {
    for (const path of ['pet.webp', 'assets/pet.webp', 'a/b/c d.png', 'x.y.png', '', '/pet.webp', 'pet.webp/', 'a//b.png', '../pet.webp', 'a/./b.png', 'a/../b.png', 'pet.', 'pet ', 'a\\b.png', 'C:/x.png', 'a?.png', 'a#b.png', 'a%2e.png', '<a>.png', 'a|b', 'a*b', 'a"b']) {
      expect(VIEW_IMAGE.asset.test(path), path).toBe(isPlainPath(path))
    }
  })

  it('is a cover of the library by a library id, or a package image; nothing else names an address', () => {
    expect(readViewImage({ cover: 'song', id: '4uLU6hMCjMI75M1A2tKUQC' })).toEqual({ cover: 'song', id: '4uLU6hMCjMI75M1A2tKUQC' })
    expect(readViewImage({ asset: 'assets/pet.webp' })).toEqual({ asset: 'assets/pet.webp' })
    expect(readViewImage(null)).toBeNull()
    for (const image of [
      { cover: 'coverArt', id: 'https://example.com/a.png' },
      { cover: 'image', id: 'https://example.com/a.png' },
      { cover: 'album', id: 'url:http://127.0.0.1/' },
      { cover: 'album', id: 'data:image/png;base64,AAAA' },
      { cover: 'album', id: 'x'.repeat(65) },
      { cover: 'toString', id: 'a1' },
      { asset: 'x'.repeat(VIEW_IMAGE.assetChars + 1) },
      { url: 'https://example.com/a.png' },
      'https://example.com/a.png',
    ]) {
      expect(readViewImage(image), JSON.stringify(image)).toBeUndefined()
    }
  })
})

describe('a view’s style (review M3)', () => {
  it.each(REFUSED_STYLES)('refuses %s', (_name, css) => {
    expect(viewStyleRefused(css)).toBe(true)
  })

  it.each(KEPT_STYLES)('keeps %s', (_name, css) => {
    expect(viewStyleRefused(css)).toBe(false)
  })
})

describe('the caps', () => {
  it('are the fixture’s, which the server and the frame are held to', () => {
    expect(fixture<{ surface: unknown; view: unknown }>('caps.json')).toMatchObject({ surface: SURFACE_CAPS, view: VIEW_CAPS })
  })
})
