// The live part: the queue as it is, kept current, and two practice songs the
// lesson adds to play next, swaps and takes out again. It never touches the
// song playing nor a song of the person's, and offers no change before the
// member said yes to player.control: the callout above leads to the yes.
// Added meets the first row; swapped, the second; taken out, the third.

import { type QueueState, songstress } from 'songstress/client'
import { Button, HStack, List, ListItem, Stack, Text, useAsync, useEffect, useState } from 'songstress/ui'
import { refusedFor } from '../../kit/grants'
import { NotYet } from '../../kit/Needs'
import { TryIt } from '../../kit/TryIt'
import type { PracticeProps } from '../../kit/types'
import { addNext, atTheEnd, mayChange, onQueue, oursOf, readQueue, swap, takeOut } from './example'

/** Two songs of the library the queue does not hold: the lesson's own, then. */
async function practiceSongs(now: QueueState): Promise<string[]> {
  const { items } = await songstress.library.listSongs({ limit: 20 })
  return items.filter((song) => !now.songs.some((queued) => queued.id === song.id)).slice(0, 2).map((song) => song.id)
}

const toCome = (now: QueueState) => now.songs.length - now.index - 1

export function Practice({ meet }: PracticeProps) {
  const may = useAsync(mayChange, [])
  const [now, setNow] = useState<QueueState | undefined>(undefined)
  const [ours, setOurs] = useState<readonly string[]>([])
  const [said, setSaid] = useState('')
  const [refused, setRefused] = useState(false)
  const read = async () => {
    try {
      setNow(await readQueue())
    } catch (error) {
      if (refusedFor(error)) setRefused(true)
    }
  }
  useEffect(() => {
    void read()
    const heard = onQueue(setNow)
    return () => heard.dispose()
  }, [])
  // Each ask, then the queue read again: the answer is the event it waits for.
  const ask = async (doing: () => Promise<string>, row: number) => {
    try {
      setSaid(await doing())
      meet(row)
    } catch (error) {
      if (refusedFor(error)) setRefused(true)
      else setSaid(`Songstress kept the queue as it was: ${(error as Error).message}`)
    }
    await read()
  }
  if (refused || may.data === false) {
    return (
      <TryIt>
        <NotYet />
      </TryIt>
    )
  }
  if (!now || may.loading) {
    return (
      <TryIt>
        <Text tone="muted">Reading the queue</Text>
      </TryIt>
    )
  }
  const mine = oursOf(now, ours)
  const add = () =>
    ask(async () => {
      const ids = await practiceSongs(now)
      setOurs((was) => [...was, ...ids])
      await addNext(ids)
      return `Added ${ids.length} to play next`
    }, 0)
  const swapped = () => ask(() => swap(now, ours).then(() => 'Swapped them'), 1)
  const out = () => ask(() => takeOut(now, ours).then(() => 'Took them out'), 2)
  const coming = now.songs.slice(now.index + 1, now.index + 6)
  return (
    <TryIt>
      <Stack gap="medium">
        <Text>{toCome(now) === 1 ? '1 song to come' : `${toCome(now)} songs to come`}</Text>
        {coming.length > 0 ? (
          <List key="coming" title="Up next">
            {coming.map((song, at) => (
              <ListItem key={`next-${at + 1}`} id={`next-${at + 1}`} title={song.title} subtitle={ours.includes(song.id) ? 'Added by this lesson' : song.artist} />
            ))}
          </List>
        ) : null}
        <HStack gap="small" wrap>
          {mine.length === 0 ? <Button key="add" title="Add two practice songs to play next" icon="add" onPress={add} /> : null}
          {mine.length > 1 ? <Button key="swap" title="Swap the practice songs" emphasis="secondary" onPress={swapped} /> : null}
          {mine.length > 0 ? <Button key="out" title="Take the practice songs out" emphasis="secondary" onPress={out} /> : null}
          {mine[0] ? <Button key="end" title="Add one more at the end" emphasis="quiet" onPress={atTheEnd(mine[0].song.id)} /> : null}
        </HStack>
        {said ? <Text key="said">{said}</Text> : null}
      </Stack>
    </TryIt>
  )
}
