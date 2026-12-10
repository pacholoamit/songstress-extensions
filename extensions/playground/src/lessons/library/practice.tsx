// The live part: the member's library a page at a time, of the kind chosen,
// read in the app; an item opened, and a search, read on the server. A second
// page meets the first row; an item opened, the second; a search, the third.

import { songstress } from 'songstress/client'
import { Button, List, ListItem, SearchField, Segmented, Stack, Text, useEffect, useState } from 'songstress/ui'
import { refusedFor } from '../../kit/grants'
import { Refused } from '../../kit/Needs'
import { TryIt } from '../../kit/TryIt'
import type { PracticeProps } from '../../kit/types'
import { type Kind, more } from './example'
import type { Opened } from './server'

const KINDS: { value: Kind; title: string }[] = [
  { value: 'songs', title: 'Songs' },
  { value: 'albums', title: 'Albums' },
  { value: 'artists', title: 'Artists' },
  { value: 'genres', title: 'Genres' },
  { value: 'playlists', title: 'Playlists' },
]

type Row = { id: string; title: string }
interface Shown {
  rows: Row[]
  total: number
  next: number | undefined
}

export function Practice({ meet }: PracticeProps) {
  const [kind, setKind] = useState<Kind>('songs')
  const knobs = <Segmented label="What" value={kind} options={KINDS} onChange={(value) => setKind(value as Kind)} />
  return (
    <TryIt knobs={knobs}>
      <Pages key={kind} kind={kind} meet={meet} />
    </TryIt>
  )
}

function Pages({ kind, meet }: { kind: Kind; meet: PracticeProps['meet'] }) {
  const [shown, setShown] = useState<Shown | undefined>(undefined)
  const [refused, setRefused] = useState(false)
  const [opened, setOpened] = useState<Opened | null | undefined>(undefined)
  const [found, setFound] = useState<string[] | undefined>(undefined)
  const load = async (from: number) => {
    try {
      const page = await more(kind, from)
      setShown((was) => ({ rows: [...(from > 0 ? (was?.rows ?? []) : []), ...page.rows], total: page.total, next: page.nextOffset }))
      return from > 0 ? meet(0) : undefined
    } catch (error) {
      if (!refusedFor(error)) throw error
      setRefused(true)
      return undefined
    }
  }
  useEffect(() => {
    void load(0)
  }, [])
  if (refused) return <Refused name="library.read" />
  const open = (row: Row) => async () => {
    const answer = await songstress.commands.execute<Opened | null>('library-open', { kind, id: row.id })
    setOpened(answer ?? null)
    return answer ? meet(1) : undefined
  }
  const search = async (text: string) => {
    if (text.trim() === '') return undefined
    setFound((await songstress.commands.execute<string[]>('library-search', { text })) ?? [])
    return meet(2)
  }
  return (
    <Stack gap="medium">
      <List emptyTitle={shown ? 'Nothing of this kind yet' : 'Reading the library'}>
        {(shown?.rows ?? []).map((row) => (
          <ListItem key={row.id} id={row.id} title={row.title} onPress={open(row)} />
        ))}
      </List>
      <Text tone="muted">{shown ? `Showing ${shown.rows.length} of ${shown.total}` : 'Reading the first page'}</Text>
      {shown?.next === undefined ? null : <Button title="Load more" icon="add" emphasis="secondary" onPress={() => load(shown.next ?? 0)} />}
      {opened === undefined ? null : (
        <Stack key="opened" gap="xsmall">
          <Text style="heading">{opened ? `Opened on the server: ${opened.title}` : 'The server found nothing by that id'}</Text>
          {(opened?.lines ?? []).map((line, at) => (
            <Text key={`line-${at + 1}`} tone="muted">
              {line}
            </Text>
          ))}
        </Stack>
      )}
      <SearchField label="Search on the server" value="" placeholder="A title, an album or an artist" onSubmit={search} />
      {found === undefined ? null : <Text key="found" tone="muted">{found.length > 0 ? `Found: ${found.join(', ')}` : 'The server found nothing'}</Text>}
    </Stack>
  )
}
