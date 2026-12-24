// The Codex pet format, version 1: a spritesheet.webp of 1536 x 1872 pixels,
// 8 columns by 9 rows of 192 x 208 cells, beside a pet.json. Each row is one
// move, played from its left; its frames each last their own time.

/** A cell of the sheet, in the image's own pixels. */
export const CELL = { width: 192, height: 208 } as const

/** The whole sheet: 8 cells across, 9 down. */
export const SHEET = { width: CELL.width * 8, height: CELL.height * 9 } as const

/** The moves of the format, in the sheet's order, top to bottom. */
export type Move = 'idle' | 'running-right' | 'running-left' | 'waving' | 'jumping' | 'failed' | 'waiting' | 'running' | 'review'

/** Each move's frames, as long as the format holds each one, in milliseconds. */
const DURATIONS: Record<Move, number[]> = {
  idle: [280, 110, 110, 140, 140, 320],
  'running-right': [120, 120, 120, 120, 120, 120, 120, 220],
  'running-left': [120, 120, 120, 120, 120, 120, 120, 220],
  waving: [140, 140, 140, 280],
  jumping: [140, 140, 140, 140, 280],
  failed: [140, 140, 140, 140, 140, 140, 140, 240],
  waiting: [150, 150, 150, 150, 150, 260],
  running: [120, 120, 120, 120, 120, 220],
  review: [150, 150, 150, 150, 150, 280],
}

const ORDER = Object.keys(DURATIONS) as Move[]

/** One move as a sprite plays it: its row, its frames and their times. */
export interface Animation {
  row: number
  frames: number
  durations: number[]
}

/** Where a move is in the sheet, and how it plays. */
export function animation(move: Move): Animation {
  const durations = DURATIONS[move]
  return { row: ORDER.indexOf(move), frames: durations.length, durations: [...durations] }
}
