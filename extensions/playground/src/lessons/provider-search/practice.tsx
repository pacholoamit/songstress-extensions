// The live part: the practice catalogue run in place (its search, a result
// opened by its id, a link read), each answer as the server would be handed
// it; and the switch that lets the source answer the member's own searches in
// Songstress. A search answered meets the first row; a result opened, the
// second; a link read, the third.

import type { CatalogType, SearchResults } from 'songstress/client'
import { Button, HStack, List, ListItem, SearchField, Stack, TextInput, useState } from 'songstress/ui'
import { TryIt } from '../../kit/TryIt'
import type { PracticeProps } from '../../kit/types'
import { PAGE } from '../providers/catalogue'
import { Answer, runInPlace, TurnOn } from '../providers/run'
import type { Ran } from '../providers/server'

const TYPES: CatalogType[] = ['track', 'album', 'artist']

type Row = { id: string; type: 'track' | 'album' | 'artist'; title: string; subtitle: string }

/** A search's answer as rows: its tracks, albums and artists. */
const rowsOf = (found: SearchResults): Row[] => [
  ...(found.tracks ?? []).map((one): Row => ({ id: one.id, type: 'track', title: one.title, subtitle: `Track · ${one.artists.join(', ')}` })),
  ...(found.albums ?? []).map((one): Row => ({ id: one.id, type: 'album', title: one.title, subtitle: `Album · ${one.artists.join(', ')}` })),
  ...(found.artists ?? []).map((one): Row => ({ id: one.id, type: 'artist', title: one.name, subtitle: 'Artist' })),
]

const nameOf = (answer: unknown) => {
  const one = answer as { title?: string; name?: string; type?: string; track?: { title: string }; album?: { title: string }; artist?: { name: string } } | null
  return one?.title ?? one?.name ?? one?.track?.title ?? one?.album?.title ?? one?.artist?.name
}

export function Practice({ meet }: PracticeProps) {
  const [text, setText] = useState('scale')
  const [link, setLink] = useState(`${PAGE}/album/scales`)
  const [searched, setSearched] = useState<Ran | undefined>(undefined)
  const [opened, setOpened] = useState<Ran | undefined>(undefined)
  const [read, setRead] = useState<Ran | undefined>(undefined)
  const search = async () => {
    const ran = await runInPlace('catalogue', 'search', { text, types: TYPES, limit: 5, offset: 0 })
    setSearched(ran)
    return 'answer' in ran ? meet(0) : undefined
  }
  const open = (row: Row) => async () => {
    const ran = await runInPlace('catalogue', row.type, row.id)
    setOpened(ran)
    return 'answer' in ran && ran.answer ? meet(1) : undefined
  }
  const resolve = async () => {
    const ran = await runInPlace('catalogue', 'resolve', link)
    setRead(ran)
    return 'answer' in ran && ran.answer ? meet(2) : undefined
  }
  const rows = searched && 'answer' in searched ? rowsOf(searched.answer as SearchResults) : []
  return (
    <TryIt>
      <Stack gap="large">
        <Stack gap="small">
          <SearchField label="Search the practice catalogue" value={text} placeholder="scale, tempo or slow down" onChange={setText} onSubmit={search} />
          {searched && 'failure' in searched ? <Answer ran={searched} said={() => ''} /> : null}
          {searched && 'answer' in searched ? (
            <List key="found" title={`Found in place: ${rows.length}`} emptyTitle="The practice catalogue has nothing by that name">
              {rows.map((row) => (
                <ListItem key={`${row.type}-${row.id}`} id={`${row.type}-${row.id}`} title={row.title} subtitle={row.subtitle} onPress={open(row)} />
              ))}
            </List>
          ) : null}
          {opened ? <Answer ran={opened} said={(answer) => (answer ? `Opened by its id: ${nameOf(answer)}` : 'Nothing by that id')} /> : null}
        </Stack>
        <HStack gap="small" align="end" wrap>
          <TextInput label="A practice link" value={link} onChange={setLink} />
          <Button title="Read the link" icon="link" emphasis="secondary" onPress={resolve} />
        </HStack>
        {read ? <Answer ran={read} said={(answer) => (answer ? `The link is ${nameOf(answer)}` : 'The link leads nowhere')} /> : null}
        <TurnOn
          lesson="provider-search"
          label="Answer my searches in Songstress"
          text="Search Songstress for “scale” or “tempo”: Playground practice answers you with these made-up results, marked as Playground’s, where your server’s admin placed the source. Nobody else sees them. Turn this off, or press Do it again, to stop."
        />
      </Stack>
    </TryIt>
  )
}
