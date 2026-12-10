import type { SpriteAnimation, SpriteBlock } from '../api/index'

// A sprite's arithmetic, for every app that plays one: which frames of its
// image, for how long, and whether they fit the image at all. Frame `i` of
// row `r` is at x = i × frameWidth, y = r × frameHeight.

/** One animation of a sprite, ready to draw: the image's grid, the row, how
 * many of its frames, and how long one pass of them takes. */
export interface SpriteRun {
  /** Frames across the image. */
  columns: number
  /** Rows down the image. */
  rows: number
  /** The row played, from 0. */
  row: number
  /** How many of the row's frames, from its left. */
  frames: number
  /** One pass of those frames, in milliseconds. */
  durationMs: number
  /** Each frame's own duration, in milliseconds, when the sprite gives them:
   * `durationMs` is their sum. Left out, every frame lasts the same. */
  frameMs?: number[]
  /** Whether it plays again from its first frame. */
  loop: boolean
}

/** Frames a second when a sprite says none. */
const DEFAULT_RATE = 8

function runOf(animation: SpriteAnimation, columns: number, rows: number, rate: number): SpriteRun | null {
  if (animation.frames > columns || animation.row + 1 > rows) return null
  return {
    columns,
    rows,
    row: animation.row,
    frames: animation.frames,
    durationMs: animation.durations
      ? animation.durations.reduce((sum, ms) => sum + ms, 0)
      : Math.round((animation.frames / (animation.rate ?? rate)) * 1000),
    loop: animation.loop ?? true,
    ...(animation.durations ? { frameMs: [...animation.durations] } : {}),
  }
}

/**
 * A sprite's first animation and the one that follows it (`then`, which
 * plays at the sprite's own rate when it names none), or null when its frames
 * do not fit its image: more frames than the image has across, or a row
 * below its last.
 * @param sprite - The sprite, as the reader kept it.
 * @param asset - Its image's size in pixels, from the extension's list of assets.
 * @example
 * ```ts
 * import { spriteRuns } from 'songstress/ui/reader'
 *
 * const sprite = { type: 'sprite' as const, source: { asset: 'assets/pet.webp' }, frameWidth: 192, frameHeight: 208, frames: 6, row: 1, loop: false, then: { row: 0, frames: 6 } }
 * const runs = spriteRuns(sprite, { width: 1536, height: 1872 })
 * // runs?.first: row 1, 6 frames over 750 ms, once; runs?.then: row 0, again and again
 * ```
 */
export function spriteRuns(sprite: SpriteBlock, asset: { width: number; height: number }): { first: SpriteRun; then?: SpriteRun } | null {
  const columns = Math.floor(asset.width / sprite.frameWidth)
  const rows = Math.floor(asset.height / sprite.frameHeight)
  const rate = sprite.rate ?? DEFAULT_RATE
  const first = runOf({ row: sprite.row ?? 0, frames: sprite.frames, rate, loop: sprite.loop, durations: sprite.durations }, columns, rows, rate)
  if (!first) return null
  if (!sprite.then) return { first }
  const then = runOf(sprite.then, columns, rows, rate)
  return then ? { first, then } : null
}
