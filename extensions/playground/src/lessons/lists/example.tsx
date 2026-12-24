// #region example
import type { Action } from 'songstress'
import {
  Button, Glyph, List, ListItem, SearchField, Stack, Switch, useState,
} from 'songstress/ui'

export const STATIONS = ['Night radio', 'Morning coffee', 'Rainy train',
  'Long drive', 'Kitchen dance', 'Slow Sunday', 'Late study', 'Road trip',
  'Old favourites', 'New this week', 'Quiet focus', 'First snow']
const PAGE = 5
const SOON = 'First snow'

export function Example({ order, onPress, onSearch, onMore }: {
  order: 'added' | 'name'
  onPress?: (name: string) => Action | void
  onSearch?: (words: string) => Action | void
  onMore?: () => Action | void
}) {
  const [words, setWords] = useState('')
  const [shown, setShown] = useState(PAGE)
  const [on, setOn] = useState<Record<string, boolean>>({})
  const typed = words.trim().toLowerCase()
  const found = STATIONS.filter((name) => name.toLowerCase().includes(typed))
  const rows = order === 'name' ? [...found].sort() : found
  return (
    <Stack gap="small">
      <SearchField label="Search the stations" value={words}
        onChange={(value) => (setWords(value), onSearch?.(value))} />
      <List title="Stations" emptyTitle="No station by that name">
        {rows.slice(0, shown).map((name) => (
          <ListItem key={name} id={name} title={name}
            subtitle={name === SOON ? 'Opens in winter' : undefined}
            disabled={name === SOON} leading={<Glyph name="radio" />}
            trailing={<Switch label={`Follow ${name}`} value={!!on[name]}
              onChange={(now) => setOn({ ...on, [name]: now })} />}
            onPress={() => onPress?.(name)} />
        ))}
      </List>
      {rows.length > shown ? (
        <Button title="Show more" emphasis="quiet"
          onPress={() => (setShown(shown + PAGE), onMore?.())} />
      ) : null}
    </Stack>
  )
}
// #endregion
