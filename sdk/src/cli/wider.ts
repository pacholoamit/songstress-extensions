// What `songstress check` warns of beside since.ts: more of something than
// hosts took before a version. A host before it holds the older number, in
// its own schema or at the package's files, and refuses the install, so
// `engines.songstress` has to leave it out.

import { stat } from 'node:fs/promises'
import { join } from 'node:path'
import { compareVersions, parseVersion, type Version } from '../manifest/semver.ts'
import type { Finding } from './check.ts'
import { ask } from './floor.ts'

/** How much there is at a place: the entries of a list, the characters of a text, or the number written there. */
const AMOUNT = {
  entries: (value: unknown) => (Array.isArray(value) ? value.length : 0),
  characters: (value: unknown) => (typeof value === 'string' ? value.length : 0),
  number: (value: unknown) => (typeof value === 'number' ? value : 0),
} as const

/** The version that takes more, and what a host before it took at each place, at most: a path as since.json writes
 * one, `*` for an array's items. */
export const WIDER_SINCE = '0.1.18'
export const TOOK_BEFORE: readonly { readonly at: string; readonly of: keyof typeof AMOUNT; readonly most: number }[] = [
  { at: '/keywords', of: 'entries', most: 10 },
  { at: '/screenshots', of: 'entries', most: 6 },
  { at: '/contributes/commands', of: 'entries', most: 50 },
  { at: '/contributes/settings', of: 'entries', most: 50 },
  { at: '/contributes/settings/*/options', of: 'entries', most: 50 },
  { at: '/contributes/settings/*/default', of: 'characters', most: 2000 },
  { at: '/contributes/settings/*/maxLength', of: 'number', most: 2000 },
  { at: '/contributes/context', of: 'entries', most: 20 },
  { at: '/contributes/pages', of: 'entries', most: 20 },
  { at: '/contributes/views', of: 'entries', most: 10 },
  { at: '/contributes/assets', of: 'entries', most: 50 },
  { at: '/contributes/themes', of: 'entries', most: 20 },
  { at: '/contributes/jobs', of: 'entries', most: 20 },
  { at: '/contributes/routes', of: 'entries', most: 50 },
  { at: '/contributes/overlays', of: 'entries', most: 2 },
  { at: '/contributes/overlays/*/size/width', of: 'number', most: 360 },
  { at: '/contributes/providers/links/*/patterns', of: 'entries', most: 50 },
]

/** What a host before that version took of a package's files: an asset's and an in-app view's bytes, and the assets'
 * pixels in all. */
const FILES_BEFORE = { asset: 1 << 20, view: 2 << 20, pixels: 4096 * 4096 }

interface Place {
  readonly value: unknown
  readonly pointer: string
}

/** What a manifest holds at a path, each with its JSON Pointer. */
function valuesAt(value: unknown, path: readonly string[], pointer = ''): Place[] {
  const [key, ...rest] = path
  if (key === undefined) return [{ value, pointer }]
  if (value === null || typeof value !== 'object') return []
  if (key === '*') return Array.isArray(value) ? value.flatMap((item, index) => valuesAt(item, rest, `${pointer}/${index}`)) : []
  const held = (value as Record<string, unknown>)[key]
  return held === undefined ? [] : valuesAt(held, rest, `${pointer}/${key}`)
}

/** More than an older host took: what there is, and what it took. */
interface More {
  readonly pointer: string
  readonly said: string
}

const more = (count: number, unit: string, most: number) => `${count}${unit}, and a host before API ${WIDER_SINCE} takes ${most} at most`

/** The first place of each path that holds more. */
function moreInManifest(manifest: unknown): More[] {
  return TOOK_BEFORE.flatMap(({ at, of, most }) => {
    const over = valuesAt(manifest, at.split('/').slice(1)).find(({ value }) => AMOUNT[of](value) > most)
    return over ? [{ pointer: over.pointer, said: more(AMOUNT[of](over.value), of === 'number' ? '' : ` ${of}`, most) }] : []
  })
}

/** The banner, which an older host holds to 16:9 to the pixel. */
function bannerOff(manifest: { readonly banner?: { readonly width: number; readonly height: number } }): More[] {
  const { banner } = manifest
  if (!banner || banner.width * 9 === banner.height * 16) return []
  return [{ pointer: '/banner', said: `${banner.width} by ${banner.height} is not 16:9 to the pixel, and a host before API ${WIDER_SINCE} refuses it` }]
}

/** An image or a view of the package, as the manifest declares it. */
interface Declared {
  readonly path: string
  readonly inApp?: boolean
  readonly width?: number
  readonly height?: number
}

/** The files, and the assets' pixels in all, that hold more. */
async function moreInFiles(folder: string, manifest: unknown): Promise<More[]> {
  const { assets = [], views = [] } = (manifest as { contributes?: { assets?: readonly Declared[]; views?: readonly Declared[] } }).contributes ?? {}
  const files = [
    ...assets.map((one, index) => ({ one, pointer: `/contributes/assets/${index}`, most: FILES_BEFORE.asset })),
    ...views.map((one, index) => ({ one, pointer: `/contributes/views/${index}`, most: FILES_BEFORE.view })).filter(({ one }) => one.inApp),
  ]
  const sizes = await Promise.all(files.map(({ one }) => stat(join(folder, one.path)).then(({ size }) => size, () => 0)))
  const heavy = files.flatMap(({ one, pointer, most }, index) => (sizes[index]! > most ? [{ pointer, said: `${one.path} is ${more(sizes[index]!, ' bytes', most)}` }] : []))
  const pixels = assets.reduce((sum, { width = 0, height = 0 }) => sum + width * height, 0)
  return pixels > FILES_BEFORE.pixels ? [...heavy, { pointer: '/contributes/assets', said: more(pixels, ' pixels in all', FILES_BEFORE.pixels) }] : heavy
}

/** What the manifest and the package's files hold more of than every host the range takes. */
export async function widerThanEngines(folder: string, manifest: object, range: string, floor: Version): Promise<Finding[]> {
  if (compareVersions(parseVersion(WIDER_SINCE)!, floor) <= 0) return []
  const found = [...moreInManifest(manifest), ...bannerOff(manifest), ...(await moreInFiles(folder, manifest))]
  return found.map(({ pointer, said }) => ({ code: 'ENGINE_LIMIT_NEWER', pointer, message: `${said}: ${ask(range, floor, WIDER_SINCE)}` }))
}
