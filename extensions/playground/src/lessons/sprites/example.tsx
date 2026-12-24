// #region example
import type { SpriteAnimation } from 'songstress'
import { Button, HStack, Sprite, spriteRuns, useState } from 'songstress/ui'
import manifest from '../../../songstress.json'

// The practice sheet, in contributes.assets: rows of 192 by 208 frames.
const SHEET = { source: { asset: 'assets/sprite.webp' },
  frameWidth: 192, frameHeight: 208 }
const ASSET = manifest.contributes.assets
  .find((asset) => asset.path === SHEET.source.asset)

// One row a move. The idle holds its first and last frames longer.
export const MOVES = {
  idle: { row: 0, frames: 6, durations: [280, 180, 180, 180, 180, 320] },
  wave: { row: 3, frames: 4, rate: 6 },
  jump: { row: 4, frames: 5, rate: 6 },
  run: { row: 7, frames: 6, rate: 7 },
} satisfies Record<string, SpriteAnimation>
export type Move = keyof typeof MOVES

const WAVE_ONCE = { ...SHEET, ...MOVES.wave, loop: false, then: MOVES.idle }

export function Example({ move, loop, playing, onIdle }: {
  move: Move
  loop: boolean
  playing: boolean
  onIdle?: () => void
}) {
  const [round, setRound] = useState(0)
  const wave = () => {
    setRound(round + 1)
    // spriteRuns says how long the wave lasts before `then` takes over.
    const runs = ASSET && spriteRuns({ type: 'sprite', ...WAVE_ONCE }, ASSET)
    setTimeout(() => onIdle?.(), runs?.first.durationMs ?? 0)
  }
  return (
    <HStack gap="large" align="end">
      <Sprite {...SHEET} {...MOVES[move]} loop={loop} playing={playing} />
      <Sprite key={`wave-${round}`} {...WAVE_ONCE}
        description="A small dog waves once, then waits" />
      <Button title="Wave once, then idle" icon="play" onPress={wave} />
    </HStack>
  )
}
// #endregion
