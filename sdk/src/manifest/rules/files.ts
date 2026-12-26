// PATH_OUTSIDE_PACKAGE, BANNER_NOT_16_9, ASSET_TYPE and ASSET_DUPLICATE.

import type { Report } from '../codes'
import { pointerOf } from '../pointer'
import type { Manifest } from '../types.generated'
import type { Rule } from './rule'
import { isPlainPath } from '../../paths'

type Located = [pointer: string, path: string]

function listed(manifest: Manifest): Located[] {
  const screenshots = (manifest.screenshots ?? []).map<Located>((shot, i) => [pointerOf('screenshots', i, 'path'), shot.path])
  const views = (manifest.contributes?.views ?? []).map<Located>((view, i) => [
    pointerOf('contributes', 'views', i, 'path'),
    view.path,
  ])
  const assets = (manifest.contributes?.assets ?? []).map<Located>((asset, i) => [
    pointerOf('contributes', 'assets', i, 'path'),
    asset.path,
  ])
  // A theme whose looks are written in the manifest names no file.
  const themes = (manifest.contributes?.themes ?? []).flatMap<Located>((theme, i) =>
    theme.path === undefined ? [] : [[pointerOf('contributes', 'themes', i, 'path'), theme.path]],
  )
  return [...screenshots, ...views, ...assets, ...themes]
}

function single(manifest: Manifest): Located[] {
  const found: [string, string | undefined][] = [
    ['/icon/path', manifest.icon?.path],
    ['/banner/path', manifest.banner?.path],
    ['/entry/server', manifest.entry?.server],
    ['/entry/client', manifest.entry?.client],
  ]
  return found.filter((entry): entry is Located => entry[1] !== undefined)
}

function checkPath([pointer, path]: Located, report: Report): void {
  if (isPlainPath(path)) return
  report('PATH_OUTSIDE_PACKAGE', pointer, `"${path}" must be a plain path inside the package, such as assets/icon.png.`)
}

export const filePaths: Rule = (manifest, report) => {
  for (const located of [...single(manifest), ...listed(manifest)]) checkPath(located, report)
}

/** 16:9, a hundredth more or less: a card crops that much unseen, and an image scaled by a tool is often a pixel off. */
export const bannerShape: Rule = (manifest, report) => {
  const banner = manifest.banner
  if (!banner || Math.abs(banner.width * 9 - banner.height * 16) * 100 <= banner.height * 16) return
  report('BANNER_NOT_16_9', '/banner', `A banner is 16:9. ${banner.width} by ${banner.height} is not.`)
}

/** The endings of a package's own images: the types the server serves them as, decided again by their bytes. */
const ASSET_ENDING = /\.(?:png|jpg|jpeg|webp)$/

export const assetFiles: Rule = (manifest, report) => {
  const seen = new Set<string>()
  for (const [i, asset] of (manifest.contributes?.assets ?? []).entries()) {
    const at = pointerOf('contributes', 'assets', i, 'path')
    if (!ASSET_ENDING.test(asset.path)) {
      report('ASSET_TYPE', at, `"${asset.path}" is no PNG, JPEG or WebP: an asset's path ends in .png, .jpg, .jpeg or .webp.`)
    }
    if (seen.has(asset.path)) report('ASSET_DUPLICATE', at, `"${asset.path}" is already an asset.`)
    seen.add(asset.path)
  }
}
