import type { CoverBlock, ProseTextBlock, SkeletonBlock, SpriteAnimation, SpriteBlock } from '../api/index'
import { listOf, objectOf } from './json'
import { buttonOf, referenceIn } from './actions'
import { UI_CAPS as CAPS } from './caps'
import { imageFileName } from './files'
import { assetPath, capped, choice, clipped, flag, LIBRARY_TYPES, put, spendOne, whole, within, type Reading } from './read'
import { spriteRuns } from './sprite'
import { SIZES } from './tokens'
import type { DrawnCanvas, DrawnEmpty, DrawnEmptyState } from './types'

/**
 * The readers of what a tree shows rather than does (vocabulary 3): prose, a
 * sprite, a cover, an empty state, a skeleton, and a canvas of client code's.
 * Each rebuilds its node field by field, as every reader does.
 */

type Raw = Record<string, unknown>

/** The highest row of a sprite's image. */
const SPRITE_ROWS = CAPS.spriteFrames - 1

export function proseBlock(raw: Raw): ProseTextBlock | null {
  const blocks = capped(raw.blocks, CAPS.prose).flatMap((item) => {
    const text = clipped(item, CAPS.text)
    return text ? [text] : []
  })
  return blocks.length > 0 ? { type: 'prose', blocks } : null
}

/** Each frame's own duration: one whole number of milliseconds within the
 * caps for each of `frames`, or undefined (the list left out) for anything
 * else. */
function durationsOf(value: unknown, frames: number): number[] | undefined {
  if (!Array.isArray(value) || value.length !== frames) return undefined
  const list = listOf(value).map((item) => whole(item, CAPS.spriteFrameMinMs, CAPS.spriteFrameMaxMs))
  return list.every((item) => item !== undefined) ? (list as number[]) : undefined
}

/** A sprite's follow-on animation; undefined when its row or frames do not read. */
function animationOf(raw: Raw): SpriteAnimation | undefined {
  const row = whole(raw.row, 0, SPRITE_ROWS)
  const frames = whole(raw.frames, 1, CAPS.spriteFrames)
  if (row === undefined || frames === undefined) return undefined
  const animation: SpriteAnimation = { row, frames }
  put(animation, 'rate', within(raw.rate, 1, CAPS.spriteRate))
  put(animation, 'durations', durationsOf(raw.durations, frames))
  put(animation, 'loop', flag(raw.loop))
  return animation
}

/** A sprite's image: one of the package's own, or one of the extension's
 * files that is an image; null for anything else. */
function spriteSource(value: unknown): SpriteBlock['source'] | null {
  const raw = objectOf(value)
  if (raw.file !== undefined) {
    const file = imageFileName(raw.file)
    return file ? { file } : null
  }
  const asset = assetPath(raw.asset)
  return asset ? { asset } : null
}

/** A sprite: left out when a number it needs is outside its cap, or, when
 * the reader knows the asset's size, when its frames do not fit the image
 * (a file's size is the app's to check, once it has it). */
export function spriteBlock(raw: Raw, reading: Reading): SpriteBlock | null {
  const source = spriteSource(raw.source)
  const frameWidth = whole(raw.frameWidth, 1, CAPS.spriteSide)
  const frameHeight = whole(raw.frameHeight, 1, CAPS.spriteSide)
  const frames = whole(raw.frames, 1, CAPS.spriteFrames)
  if (!source || frameWidth === undefined || frameHeight === undefined || frames === undefined) return null
  const sprite: SpriteBlock = { type: 'sprite', source, frameWidth, frameHeight, frames }
  put(sprite, 'row', whole(raw.row, 0, SPRITE_ROWS))
  put(sprite, 'rate', within(raw.rate, 1, CAPS.spriteRate))
  put(sprite, 'durations', durationsOf(raw.durations, frames))
  put(sprite, 'loop', flag(raw.loop))
  if (raw.then !== undefined) put(sprite, 'then', animationOf(objectOf(raw.then)))
  put(sprite, 'playing', flag(raw.playing))
  put(sprite, 'size', choice(raw.size, SIZES))
  put(sprite, 'description', clipped(raw.description, 200))
  const size = 'asset' in source ? reading.assets?.get(source.asset) : undefined
  return size && !spriteRuns(sprite, size) ? null : sprite
}

export function coverBlock(raw: Raw): CoverBlock | null {
  const of = choice(raw.of, LIBRARY_TYPES)
  const id = clipped(raw.id)
  if (!of || !id) return null
  const cover: CoverBlock = { type: 'cover', of, id }
  put(cover, 'size', choice(raw.size, SIZES))
  put(cover, 'description', clipped(raw.description, 200))
  return cover
}

/** What a list, a grid, a tree or a table shows with nothing to show, and
 * the empty block: a title, a sentence, an icon, a button. */
export function emptyStateOf(value: unknown, reading: Reading): DrawnEmptyState | undefined {
  const raw = objectOf(value)
  const title = clipped(raw.title)
  if (!title) return undefined
  const empty: DrawnEmptyState = { title }
  put(empty, 'text', clipped(raw.text, 400))
  put(empty, 'icon', clipped(raw.icon, 40))
  put(empty, 'button', buttonOf(raw.button, reading))
  return empty
}

export function emptyBlock(raw: Raw, reading: Reading): DrawnEmpty | null {
  const state = emptyStateOf(raw, reading)
  return state ? { type: 'empty', ...state } : null
}

export function skeletonBlock(raw: Raw): SkeletonBlock {
  const block: SkeletonBlock = { type: 'skeleton' }
  put(block, 'shape', choice(raw.shape, ['text', 'row', 'card', 'image'] as const))
  put(block, 'count', whole(raw.count, 1, 10))
  return block
}

/** A canvas: in a mounted tree alone, since its `draw` is a function. A side
 * outside 32 to 720 points, or no description, leaves it out. */
export function canvasBlock(raw: Raw, reading: Reading): DrawnCanvas | null {
  const height = within(raw.height, 32, CAPS.canvasSide)
  const description = clipped(raw.description, 200)
  if (height === undefined || !description) return null
  const draw = referenceIn(raw.draw, reading)
  if (!draw) return null
  spendOne(reading, 'canvases')
  const canvas: DrawnCanvas = { type: 'canvas', height, description, draw }
  put(canvas, 'width', within(raw.width, 32, CAPS.canvasSide))
  put(canvas, 'context', choice(raw.context, ['2d', 'webgl2'] as const))
  put(canvas, 'motion', choice(raw.motion, ['decorative', 'essential'] as const))
  put(canvas, 'onPointer', referenceIn(raw.onPointer, reading))
  return canvas
}
