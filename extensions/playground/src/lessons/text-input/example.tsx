// #region example
import type { Action } from 'songstress'
import {
  Button, SearchField, Stack, Text, TextInput, useState,
} from 'songstress/ui'

const SONGS = ['So What', 'Freddie Freeloader', 'Blue in Green', 'All Blues']
const matching = (text: string) => SONGS.filter((song) =>
  song.toLowerCase().includes(text.trim().toLowerCase()))
export type Typed = 'name' | 'search'

export function Example({ multiline, maxLength, onTyped }: {
  multiline: boolean
  maxLength?: number
  // How Playground hears a name kept and a search made.
  onTyped?: (which: Typed, text: string) => Action | void
}) {
  const [name, setName] = useState('')
  const [kept, setKept] = useState('')
  const [wrong, setWrong] = useState(false)
  const [search, setSearch] = useState('')
  const found = matching(search)
  const keep = (text: string) => {
    setWrong(text.trim() === '')
    if (text.trim() === '') return undefined
    setKept(text.trim())
    return onTyped?.('name', text)
  }
  const count = maxLength ? `${name.length} of ${maxLength}` : undefined
  return (
    <Stack gap="small">
      <TextInput label="Playlist name" value={name} placeholder="Late drives"
        multiline={multiline} maxLength={maxLength} help={count}
        onChange={setName} onSubmit={keep} />
      {multiline ? <Button title="Keep it" onPress={() => keep(name)} /> : null}
      {wrong ? <Text tone="danger">Give it a name of one letter or more.</Text>
        : <Text tone="muted">{kept ? `Kept as ${kept}` : 'Not kept yet'}</Text>}
      <SearchField label="Search songs" value={search} placeholder="A title"
        onChange={(text) => {
          setSearch(text)
          if (text.trim() && matching(text)[0]) return onTyped?.('search', text)
        }} />
      <Text>{found.join(', ') || 'No song by that name'}</Text>
    </Stack>
  )
}
// #endregion
