// #region example
import type { Action, TableCell } from 'songstress'
import { Stack, Table, Text, useState } from 'songstress/ui'

type Listener = [name: string, now: TableCell | string, heard: number,
  at: string, plays: number]
const badge = (text: string, tone: 'success' | 'warning'): TableCell =>
  ({ type: 'badge', text, tone })

export const PEOPLE: Listener[] = [
  ['Prince', badge('Listening', 'success'), 0.9, '2026-11-30T13:05Z', 128],
  ['Reyna', badge('Away', 'warning'), 0.4, '2026-11-29T00:30Z', 96],
  ['Edward', 'Quiet', 0.15, '2026-11-27T04:00Z', 41],
]
const COLUMNS = [
  { id: 'name', title: 'Who' },
  { id: 'now', title: 'Now' },
  { id: 'heard', title: 'Of the song' },
  { id: 'at', title: 'Last heard' },
  { id: 'plays', title: 'Plays', align: 'end' as const },
]

export function Example({ columns, empty, onPress }: {
  columns: number
  empty: boolean
  onPress?: (name: string) => Action | void
}) {
  const [chosen, setChosen] = useState('')
  const rows = (empty ? [] : PEOPLE).map(([name, now, heard, at, plays]) => ({
    id: name,
    cells: [name, now, { type: 'progress', value: heard } as const,
      { type: 'time', at } as const, plays].slice(0, columns),
    onPress: () => (setChosen(name), onPress?.(name)),
  }))
  return (
    <Stack gap="small">
      <Table columns={COLUMNS.slice(0, columns)} rows={rows}
        empty={{ title: 'No one has listened yet', icon: 'people' }} />
      <Text tone="muted">
        {chosen ? `Pressed: ${chosen}` : 'Nothing pressed yet'}
      </Text>
    </Stack>
  )
}
// #endregion
