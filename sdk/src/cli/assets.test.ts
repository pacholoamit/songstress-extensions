import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, describe, expect, it } from 'vitest'
import { assetsUnfit } from './assets.ts'

// songstress check's warning of an asset a server would refuse at its install.

const root = mkdtempSync(join(tmpdir(), 'songstress-assets-'))
afterAll(() => rmSync(root, { recursive: true, force: true }))

const be32 = (n: number) => [n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255]
const le24 = (n: number) => [n & 255, (n >>> 8) & 255, (n >>> 16) & 255]
const text = (s: string) => [...new TextEncoder().encode(s)]

/** The headers of a PNG, a WebP and a JPEG of a size: all an install reads of them. */
const png = (width: number, height: number) =>
  Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, ...text('IHDR'), ...be32(width), ...be32(height), 8, 6, 0, 0, 0, 0, 0, 0, 0])
const webp = (width: number, height: number, flags = 0) =>
  Uint8Array.from([...text('RIFF'), 22, 0, 0, 0, ...text('WEBPVP8X'), 10, 0, 0, 0, flags, 0, 0, 0, ...le24(width - 1), ...le24(height - 1)])
/** A PNG that moves: an APNG's acTL chunk (two frames, played for ever) after its header. */
const apng = (width: number, height: number) => Uint8Array.from([...png(width, height), 0, 0, 0, 8, ...text('acTL'), ...be32(2), ...be32(0), 0, 0, 0, 0])
const jpeg = (width: number, height: number) =>
  Uint8Array.from([
    0xff, 0xd8, 0xff, 0xe0, 0, 16, ...text('JFIF'), 0, 1, 1, 0, 0, 1, 0, 1, 0, 0,
    0xff, 0xc0, 0, 17, 8, height >> 8, height & 255, width >> 8, width & 255, 3, 1, 0x22, 0, 2, 0x11, 1, 3, 0x11, 1, 0xff, 0xd9,
  ])

function extension(name: string, files: Record<string, Uint8Array | string>): string {
  const folder = join(root, name)
  for (const [path, data] of Object.entries(files)) {
    mkdirSync(join(folder, path, '..'), { recursive: true })
    writeFileSync(join(folder, path), data)
  }
  return folder
}

const declared = (assets: { path: string; width: number; height: number }[]) => ({ contributes: { assets } })

describe('an asset a server would refuse', () => {
  it('is not warned of when each file is the image, at the size, the manifest says', async () => {
    const folder = extension('fine', { 'assets/mark.png': png(256, 256), 'assets/pet.webp': webp(1536, 1872), 'assets/shot.jpg': jpeg(640, 480) })
    const manifest = declared([
      { path: 'assets/mark.png', width: 256, height: 256 },
      { path: 'assets/pet.webp', width: 1536, height: 1872 },
      { path: 'assets/shot.jpg', width: 640, height: 480 },
    ])
    expect(await assetsUnfit(folder, manifest)).toEqual([])
    expect(await assetsUnfit(folder, {})).toEqual([])
  })

  it('is warned of at the asset: not there, another size, another type, no image, or over 4 MiB', async () => {
    const folder = extension('unfit', {
      'assets/small.png': png(128, 128),
      'assets/drawn.png': '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"/>',
      'assets/named.webp': png(64, 64),
      'assets/noise.jpg': 'not an image',
      'assets/huge.png': new Uint8Array((4 << 20) + 1),
    })
    const manifest = declared([
      { path: 'assets/gone.png', width: 10, height: 10 },
      { path: 'assets/small.png', width: 256, height: 256 },
      { path: 'assets/drawn.png', width: 10, height: 10 },
      { path: 'assets/named.webp', width: 64, height: 64 },
      { path: 'assets/noise.jpg', width: 10, height: 10 },
      { path: 'assets/huge.png', width: 10, height: 10 },
    ])
    const found = await assetsUnfit(folder, manifest)
    expect(found.map(({ code, pointer }) => [code, pointer])).toEqual([
      ['ASSET_IMAGE', '/contributes/assets/0'],
      ['ASSET_IMAGE', '/contributes/assets/1'],
      ['ASSET_IMAGE', '/contributes/assets/2'],
      ['ASSET_IMAGE', '/contributes/assets/3'],
      ['ASSET_IMAGE', '/contributes/assets/4'],
      ['ASSET_TOO_LARGE', '/contributes/assets/5'],
    ])
    expect(found[1]?.message).toContain('is 128 by 128 pixels; the manifest says 256 by 256')
    expect(found[3]?.message).toContain('is not the WebP its name says')
  })

  it('is warned of when it is animated, a PNG or a WebP, as a server reads it', async () => {
    const folder = extension('moving', { 'assets/moves.png': apng(64, 64), 'assets/moves.webp': webp(64, 64, 0x12), 'assets/still.webp': webp(64, 64, 0x10) })
    const manifest = declared([
      { path: 'assets/moves.png', width: 64, height: 64 },
      { path: 'assets/moves.webp', width: 64, height: 64 },
      { path: 'assets/still.webp', width: 64, height: 64 },
    ])
    const found = await assetsUnfit(folder, manifest)
    expect(found.map(({ code, pointer }) => [code, pointer])).toEqual([
      ['ASSET_IMAGE', '/contributes/assets/0'],
      ['ASSET_IMAGE', '/contributes/assets/1'],
    ])
    expect(found[0]?.message).toContain('is animated')
  })

  it('is warned of when the assets hold more pixels in all than four images of 4,096 by 4,096', async () => {
    const paths = ['a', 'b', 'c', 'd'].map((name) => `assets/${name}.webp`)
    const folder = extension('budget', { ...Object.fromEntries(paths.map((path) => [path, webp(4096, 4096)])), 'assets/one.webp': webp(1, 1) })
    const whole = paths.map((path) => ({ path, width: 4096, height: 4096 }))
    expect(await assetsUnfit(folder, declared(whole))).toEqual([])
    const over = await assetsUnfit(folder, declared([...whole, { path: 'assets/one.webp', width: 1, height: 1 }]))
    expect(over.map(({ code, pointer }) => [code, pointer])).toEqual([['ASSET_TOO_LARGE', '/contributes/assets']])
    expect(over[0]?.message).toContain('67108865 pixels in all')
  })
})
