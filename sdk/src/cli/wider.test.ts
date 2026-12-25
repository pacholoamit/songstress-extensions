import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { MANIFEST_SCHEMA } from '../manifest/schema'
import { schemaPaths } from '../test/schemaPaths'
import { newerThanEngines } from './since.ts'
import { TOOK_BEFORE, WIDER_SINCE } from './wider.ts'

let folder: string
beforeEach(async () => {
  folder = await mkdtemp(join(tmpdir(), 'songstress-wider-'))
})
afterEach(() => rm(folder, { recursive: true, force: true }))

const list = (count: number) => Array.from({ length: count }, (_, index) => ({ id: `c${index}` }))
const asked = (rest: object, range = '^0.1.17') => newerThanEngines(folder, { engines: { songstress: range }, ...rest })
const file = async (path: string, bytes: number) => {
  await mkdir(join(folder, path, '..'), { recursive: true })
  await writeFile(join(folder, path), new Uint8Array(bytes))
}

describe('more of something than an older host takes', () => {
  it('is warned of where it stands, with the range to ask for', async () => {
    expect(await asked({ contributes: { commands: list(51) } })).toEqual([
      {
        code: 'ENGINE_LIMIT_NEWER',
        pointer: '/contributes/commands',
        message: '51 entries, and a host before API 0.1.18 takes 50 at most: engines.songstress "^0.1.17" takes hosts from 0.1.17: ask for "^0.1.18".',
      },
    ])
    expect(await asked({ contributes: { commands: list(50) } })).toEqual([])
    expect(await asked({ contributes: { commands: list(51) } }, `^${WIDER_SINCE}`)).toEqual([])
  })

  it('is a number where one is written, and the characters of a text, never a number setting of its own', async () => {
    const settings = [
      { type: 'string', key: 'words', default: 'x'.repeat(2001) },
      { type: 'number', key: 'port', default: 8080 },
      { type: 'string', key: 'note', maxLength: 4000 },
    ]
    const overlays = [{ id: 'pet', size: { width: 420, height: 200 } }]
    const found = await asked({ contributes: { settings, overlays } })
    expect(found.map(({ pointer, message }) => [pointer, message.split(',')[0]])).toEqual([
      ['/contributes/settings/0/default', '2001 characters'],
      ['/contributes/settings/2/maxLength', '4000'],
      ['/contributes/overlays/0/size/width', '420'],
    ])
  })

  it('is a banner that is 16:9 but for a pixel', async () => {
    const banner = { path: 'banner.png', width: 1367, height: 769 }
    expect((await asked({ banner })).map(({ pointer }) => pointer)).toEqual(['/banner'])
    expect(await asked({ banner: { ...banner, width: 1280, height: 720 } })).toEqual([])
  })

  it('is an image, an in-app view and the images together, at the files', async () => {
    await file('assets/large.png', (1 << 20) + 1)
    await file('assets/small.png', 1 << 20)
    await file('dist/large.html', (2 << 20) + 1)
    const assets = [
      { path: 'assets/large.png', width: 4096, height: 4096 },
      { path: 'assets/small.png', width: 1, height: 1 },
      { path: 'assets/not-there.png', width: 0, height: 0 },
    ]
    const views = [
      { id: 'opened', path: 'dist/large.html' },
      { id: 'drawn', path: 'dist/large.html', inApp: true },
    ]
    expect((await asked({ contributes: { assets, views } })).map(({ code, pointer, message }) => [code, pointer, message.split(',')[0]])).toEqual([
      ['ENGINE_LIMIT_NEWER', '/contributes/assets/0', 'assets/large.png is 1048577 bytes'],
      ['ENGINE_LIMIT_NEWER', '/contributes/views/1', 'dist/large.html is 2097153 bytes'],
      ['ENGINE_LIMIT_NEWER', '/contributes/assets', '16777217 pixels in all'],
    ])
  })

  it('names places the manifest has', () => {
    const paths = new Set(schemaPaths(MANIFEST_SCHEMA))
    expect(TOOK_BEFORE.filter(({ at }) => !paths.has(at))).toEqual([])
  })
})
