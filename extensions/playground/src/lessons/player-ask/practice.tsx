// The live part: shuffle and repeat changed and put back as they were, and
// three practice songs played only into a player with nothing in it, with
// controls shown only while one of them is the song playing. Until the member
// said yes to player.control it offers none of them: the callout above leads
// to the yes. Shuffle or repeat put back meets the first row; the practice
// songs played, the second; one of their controls pressed, the third.

import { type RepeatMode, songstress } from 'songstress/client'
import { Button, HStack, Segmented, Stack, Switch, Text, useAsync, useEffect, usePlayer, useState } from 'songstress/ui'
import { refusedFor } from '../../kit/grants'
import { NotYet } from '../../kit/Needs'
import { TryIt } from '../../kit/TryIt'
import type { PracticeProps } from '../../kit/types'
import { CONTROLS, type Kept, mayControl, playPractice, putBack, setRepeat, setShuffle } from './example'

const REPEATS: { value: RepeatMode; title: string }[] = [
  { value: 'off', title: 'Off' },
  { value: 'all', title: 'All' },
  { value: 'one', title: 'One' },
]

/** Shuffle and repeat as the app last told them: `usePlayer` follows neither, their hooks do. */
function useModes(): Partial<Kept> {
  const [modes, setModes] = useState<Partial<Kept>>({})
  useEffect(() => {
    const { hooks } = songstress
    const told = [
      hooks.onShuffleChange((shuffle) => setModes((was) => ({ ...was, shuffle }))),
      hooks.onRepeatChange((repeat) => setModes((was) => ({ ...was, repeat }))),
    ]
    return () => told.forEach((one) => one.dispose())
  }, [])
  return modes
}

export function Practice({ meet }: PracticeProps) {
  const may = useAsync(mayControl, [])
  const player = usePlayer()
  const modes = useModes()
  const [kept, setKept] = useState<Kept | undefined>(undefined)
  const [practice, setPractice] = useState<readonly string[]>([])
  const [said, setSaid] = useState('')
  const [refused, setRefused] = useState(false)
  const now: Kept = { shuffle: modes.shuffle ?? player?.shuffle ?? false, repeat: modes.repeat ?? player?.repeat ?? 'off' }
  const ask = async (doing: () => Promise<unknown>) => {
    try {
      await doing()
      return true
    } catch (error) {
      if (refusedFor(error)) setRefused(true)
      else setSaid(`Songstress kept it as it was: ${(error as Error).message}`)
      return false
    }
  }
  const change = (doing: () => Promise<unknown>) => {
    setKept((was) => was ?? now)
    return ask(doing).then(() => undefined)
  }
  const back = async () => {
    if (kept && (await ask(() => putBack(kept)))) {
      setKept(undefined)
      setSaid('Shuffle and repeat are as they were')
      meet(0)
    }
  }
  const play = async () => {
    let ids: string[] = []
    if (await ask(async () => (ids = await playPractice()))) {
      setPractice(ids)
      setSaid(`Playing ${ids.length} practice songs`)
      meet(1)
    }
  }
  const control = (name: keyof typeof CONTROLS) => async () => {
    if (await ask(CONTROLS[name])) meet(2)
  }
  if (refused || may.data === false) {
    return (
      <TryIt>
        <NotYet />
      </TryIt>
    )
  }
  // Until the player answered, nothing is offered: what it held is what “put back” restores.
  if (!player || may.loading) {
    return (
      <TryIt>
        <Text tone="muted">Reading the player</Text>
      </TryIt>
    )
  }
  const ours = player.song && practice.includes(player.song.id) ? player.song : undefined
  const knobs = (
    <>
      <Switch label="Shuffle" value={now.shuffle} onChange={(on) => change(() => setShuffle(on))} />
      <Segmented label="Repeat" value={now.repeat} options={REPEATS} onChange={(mode) => change(() => setRepeat(mode as RepeatMode))} />
    </>
  )
  return (
    <TryIt knobs={knobs}>
      <Stack gap="medium">
        {kept ? <Button key="back" title="Put shuffle and repeat back" icon="undo" emphasis="secondary" onPress={back} /> : null}
        {!player.song ? (
          <Button key="play" title="Play three practice songs" icon="play" onPress={play} />
        ) : (
          <Text key="queue" tone="muted">
            {ours ? `A practice song plays: ${ours.title}` : 'Something of yours is in the player: Playground leaves it as it is'}
          </Text>
        )}
        {ours ? (
          <HStack key="controls" gap="small" wrap>
            {(Object.keys(CONTROLS) as (keyof typeof CONTROLS)[])
              .filter((name) => (name === 'Pause it' ? player.playing : name === 'Play it' ? !player.playing : true))
              .map((name) => (
                <Button key={name} title={name} emphasis="secondary" onPress={control(name)} />
              ))}
          </HStack>
        ) : null}
        {said ? <Text key="said">{said}</Text> : null}
      </Stack>
    </TryIt>
  )
}
