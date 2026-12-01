// #region example
import type { Action, IconName } from 'songstress'
import { Collapsible, Stack, Tab, Tabs, Text, useState } from 'songstress/ui'

export const SHELVES: { id: string; title: string; icon: IconName }[] = [
  { id: 'songs', title: 'Songs', icon: 'music' },
  { id: 'albums', title: 'Albums', icon: 'album' },
  { id: 'artists', title: 'Artists', icon: 'artist' },
  { id: 'playlists', title: 'Playlists', icon: 'playlist' },
  { id: 'genres', title: 'Genres', icon: 'tag' },
  { id: 'radio', title: 'Radio', icon: 'radio' },
]
const MORE = ', with more words than a tab has room for'

export function Example({ count, long, onSelect, onFold }: {
  count: number
  long: boolean
  onSelect?: (id: string) => Action | void
  onFold?: (open: boolean) => Action | void
}) {
  const [tab, setTab] = useState('songs')
  const [open, setOpen] = useState(true)
  const shown = SHELVES.slice(0, count)
  const value = shown.some((shelf) => shelf.id === tab) ? tab : 'songs'
  return (
    <Stack gap="medium">
      <Tabs value={value} onSelect={(id) => (setTab(id), onSelect?.(id))}>
        {shown.map((shelf) => (
          <Tab key={shelf.id} id={shelf.id} icon={shelf.icon}
            title={long ? `${shelf.title}${MORE}` : shelf.title}>
            <Text>{`What the ${shelf.id} tab holds, and nothing else.`}</Text>
          </Tab>
        ))}
      </Tabs>
      <Collapsible title="Credits" open={open}
        onChange={(now) => (setOpen(now), onFold?.(now))}>
        <Text>Shown while it is open. With onChange, open is yours.</Text>
      </Collapsible>
    </Stack>
  )
}
// #endregion
