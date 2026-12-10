// What the tests share: songs and player states as the client hooks tell
// them, and the sprite a drawn tree holds.

import type { PlayerState, Song, SpriteBlock } from 'songstress'
import { animation, type Move } from './format'

export const song = (id: string): Song => ({ id, title: `Song ${id}`, artist: 'The Band' })

export const player = (playing: Song | null, isPlaying = playing !== null): PlayerState => ({
  song: playing,
  playing: isPlaying,
  positionS: 0,
  durationS: 200,
  volume: 1,
})

/** The row a move is in. */
export const row = (move: Move): number => animation(move).row

/** The first sprite in a tree, as an app reads it. */
export function spriteIn(node: unknown): SpriteBlock | null {
  if (typeof node !== 'object' || node === null) return null
  if ((node as { type?: unknown }).type === 'sprite') return node as SpriteBlock
  for (const value of Object.values(node)) {
    const found = spriteIn(value)
    if (found) return found
  }
  return null
}

/** Every text a tree shows: its texts, its titles and its labels. */
export function wordsIn(node: unknown): string[] {
  if (Array.isArray(node)) return node.flatMap(wordsIn)
  if (typeof node !== 'object' || node === null) return []
  const own = ['text', 'title', 'label'].flatMap((key) => {
    const value = (node as Record<string, unknown>)[key]
    return typeof value === 'string' ? [value] : []
  })
  return [...own, ...Object.values(node).flatMap(wordsIn)]
}
