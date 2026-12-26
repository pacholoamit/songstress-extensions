// What `songstress check` warns of beside the newer fields and calls: an
// asset (contributes.assets) whose file a server would refuse when it
// installs the package: one that is not in the folder, that does not read as
// the image its name says, that is not the size the manifest states, that
// is animated, or that is over 4 MiB; and assets that hold more pixels in all
// than a package may. The server reads each file's header as this does
// (package.go), so the author hears it before an install fails.

import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { imageSize } from 'image-size'
import { LIMITS } from '../limits.ts'
import type { Finding } from './check.ts'

/** The image each ending names, as image-size calls it. */
const TYPES: Readonly<Record<string, string>> = { png: 'png', jpg: 'jpg', jpeg: 'jpg', webp: 'webp' }

/** Each of those images by its name. */
const NAMES: Readonly<Record<string, string>> = { png: 'PNG', jpg: 'JPEG', webp: 'WebP' }

/** An asset as the manifest declares it: validated before this reads it. */
interface Asset {
  readonly path: string
  readonly width: number
  readonly height: number
}

/** Whether `data` is an animated image, as the server reads it: a PNG with
 * an acTL chunk before its first IDAT (an APNG), or a WebP whose VP8X
 * header marks an animation. */
function moves(type: string, data: Uint8Array): boolean {
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength)
  const word = (at: number) => String.fromCharCode(...data.subarray(at, at + 4))
  if (type === 'webp') return data.byteLength > 20 && word(12) === 'VP8X' && ((data[20] ?? 0) & 0x02) !== 0
  if (type !== 'png') return false
  for (let at = 8; at + 8 <= data.byteLength; at += 12 + view.getUint32(at)) {
    const chunk = word(at + 4)
    if (chunk === 'acTL') return true
    if (chunk === 'IDAT') return false
  }
  return false
}

/** Why the asset's file is not the image the manifest says, or undefined. */
function imageProblem(asset: Asset, data: Uint8Array): string | undefined {
  let size: { type?: string; width?: number; height?: number }
  try {
    size = imageSize(data)
  } catch {
    return 'does not read as an image'
  }
  const named = TYPES[asset.path.slice(asset.path.lastIndexOf('.') + 1)]
  if (size.type !== named) return `is not the ${NAMES[named ?? ''] ?? 'image'} its name says`
  if (size.width !== asset.width || size.height !== asset.height) {
    return `is ${size.width} by ${size.height} pixels; the manifest says ${asset.width} by ${asset.height}`
  }
  if (moves(named, data)) return 'is animated, and an image of the package\'s own is a still one (no animated PNG or WebP)'
  return undefined
}

/** A warning for each asset a server would refuse, at the asset. */
export async function assetsUnfit(folder: string, manifest: object): Promise<Finding[]> {
  const assets = (manifest as { contributes?: { assets?: readonly Asset[] } }).contributes?.assets ?? []
  const found: Finding[] = []
  for (const [index, asset] of assets.entries()) {
    const pointer = `/contributes/assets/${index}`
    const data = await readFile(join(folder, asset.path)).catch(() => undefined)
    if (data !== undefined && data.byteLength > LIMITS.assetBytes) {
      const message = `${asset.path} is ${data.byteLength} bytes, and an asset is ${LIMITS.assetBytes >> 20} MiB at most: a server refuses the package (asset-too-large).`
      found.push({ code: 'ASSET_TOO_LARGE', pointer, message })
      continue
    }
    const problem = data === undefined ? 'is not in the folder' : imageProblem(asset, data)
    if (problem) found.push({ code: 'ASSET_IMAGE', pointer, message: `${asset.path} ${problem}: a server refuses the package when it installs it.` })
  }
  const pixels = assets.reduce((sum, asset) => sum + asset.width * asset.height, 0)
  if (pixels > LIMITS.assetPixels) {
    const message = `The package's own images hold ${pixels} pixels in all, and they may hold ${LIMITS.assetPixels} (four of 4,096 by 4,096) at most: a server refuses the package (asset-too-large).`
    found.push({ code: 'ASSET_TOO_LARGE', pointer: '/contributes/assets', message })
  }
  return found
}
