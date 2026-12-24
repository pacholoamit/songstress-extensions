// The live part: a sprite of each move, with knobs for its move, whether it
// loops and whether it plays, beside the wave that runs once and goes on to
// idle. The example tells Playground when the wave has ended (it reckons the
// run's length with spriteRuns), which meets the first row; a sprite held
// still meets the second.

import { Segmented, Switch, useState } from 'songstress/ui'
import { TryIt } from '../../kit/TryIt'
import type { PracticeProps } from '../../kit/types'
import { Example, type Move, MOVES } from './example'

export function Practice({ meet, note }: PracticeProps) {
  const [move, setMove] = useState<Move>('idle')
  const [loop, setLoop] = useState(true)
  const [playing, setPlaying] = useState(true)
  const knobs = [
    <Segmented key="move" label="Move" value={move} options={Object.keys(MOVES).map((value) => ({ value, title: value }))} onChange={(value) => setMove(value as Move)} />,
    <Switch key="loop" label="Loop" value={loop} onChange={setLoop} />,
    <Switch key="playing" label="Playing" value={playing} onChange={(value) => (setPlaying(value), value ? undefined : meet(1))} />,
  ]
  // loop and playing are true when left out, so only false is written.
  const { row, frames } = MOVES[move]
  const line = `<Sprite row={${row}} frames={${frames}}${loop ? '' : ' loop={false}'}${playing ? '' : ' playing={false}'} />`
  return (
    <TryIt knobs={knobs} line={line}>
      <Example
        move={move}
        loop={loop}
        playing={playing}
        onIdle={() => {
          note(0, 'Waved once, now idle')
          meet(0)
        }}
      />
    </TryIt>
  )
}
