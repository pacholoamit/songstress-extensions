// The live part: the member's own listening, read as them: their top artists
// in the period chosen, their plays page by page, and what they play now. A
// second period answered meets the first row; an older page, the second.

import type { NowListening, PermissionName, Play, TopItem, TopPeriod } from 'songstress/client'
import { Button, List, ListItem, Segmented, Stack, Text, useEffect, useState } from 'songstress/ui'
import { refusedFor } from '../../kit/grants'
import { Refused } from '../../kit/Needs'
import { TryIt } from '../../kit/TryIt'
import type { PracticeProps } from '../../kit/types'
import { playingNow, recentPlays, topArtists } from './example'

const PERIODS: { value: TopPeriod; title: string; words: string }[] = [
  { value: 'week', title: 'This week', words: 'this week' },
  { value: 'month', title: 'This month', words: 'this month' },
  { value: 'year', title: 'This year', words: 'this year' },
  { value: 'all', title: 'All time', words: 'of all time' },
]

/** Runs a read; a refusal for a permission says which, as the callout shows it. */
async function reading<Value>(read: () => Promise<Value>, needs: PermissionName, refuse: (name: PermissionName) => void): Promise<Value | undefined> {
  try {
    return await read()
  } catch (error) {
    if (!refusedFor(error)) throw error
    refuse(needs)
    return undefined
  }
}

export function Practice({ meet }: PracticeProps) {
  const [period, setPeriod] = useState<TopPeriod>('week')
  const [top, setTop] = useState<TopItem[] | undefined>(undefined)
  const [periods, setPeriods] = useState<readonly TopPeriod[]>([])
  const [plays, setPlays] = useState<{ plays: Play[]; next?: string } | undefined>(undefined)
  const [now, setNow] = useState<NowListening | null | undefined>(undefined)
  const [refused, setRefused] = useState<PermissionName | undefined>(undefined)
  useEffect(() => {
    void reading(() => topArtists(period), 'listening.history', setRefused).then((answer) => {
      if (!answer) return
      setTop(answer)
      setPeriods((was) => (was.includes(period) ? was : [...was, period]))
    })
  }, [period])
  useEffect(() => {
    if (periods.length > 1) meet(0)
  }, [periods])
  useEffect(() => {
    void reading(() => recentPlays(), 'listening.history', setRefused).then((answer) => answer && setPlays(answer))
    void reading(playingNow, 'listening.read', setRefused).then((answer) => answer !== undefined && setNow(answer))
  }, [])
  const older = async () => {
    const answer = await reading(() => recentPlays(plays?.next), 'listening.history', setRefused)
    if (!answer) return undefined
    setPlays((was) => ({ plays: [...(was?.plays ?? []), ...answer.plays], next: answer.next }))
    return meet(1)
  }
  const knobs = <Segmented label="Period" value={period} options={PERIODS} onChange={(value) => setPeriod(value as TopPeriod)} />
  if (refused) {
    return (
      <TryIt knobs={knobs}>
        <Refused name={refused} />
      </TryIt>
    )
  }
  const words = PERIODS.find((each) => each.value === period)?.words ?? ''
  return (
    <TryIt knobs={knobs}>
      <Stack gap="medium">
        <Text style="heading">{`Your top artists ${words}`}</Text>
        <List emptyTitle={top ? 'No plays in this period' : 'Reading your listening'}>
          {(top ?? []).map((item, at) => (
            <ListItem key={`top-${at + 1}`} id={`top-${at + 1}`} title={item.name} subtitle={`${item.plays} plays, ${item.minutes} minutes`} />
          ))}
        </List>
        <Text style="heading">Your recent plays</Text>
        <List emptyTitle={plays ? 'No plays yet' : 'Reading your plays'}>
          {(plays?.plays ?? []).map((play, at) => (
            <ListItem key={`play-${at + 1}`} id={`play-${at + 1}`} title={play.song.title} subtitle={play.song.artist} />
          ))}
        </List>
        {plays?.next ? <Button title="Older plays" icon="clock" emphasis="secondary" onPress={older} /> : null}
        <Text tone="muted">{now ? `Playing now: ${now.song.title}, on ${now.device}` : 'Nothing plays now, or you listen privately'}</Text>
      </Stack>
    </TryIt>
  )
}
