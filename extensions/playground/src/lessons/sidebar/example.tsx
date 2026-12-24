// #region example
import { type Action, songstress, type SidebarBadge } from 'songstress/client'
import { Button, HStack, List, ListItem, Stack } from 'songstress/ui'
import manifest from '../../../songstress.json'

// Playground's own entries, as its songstress.json declares them.
const entries = manifest.contributes.sidebar as {
  id: string; title: string; page?: string; when?: string; order?: number
}[]

// The badge of the entry "playground", in this app, until it is set again.
const setBadge = (badge: SidebarBadge) =>
  songstress.ui.sidebar.setBadge('playground', badge)

export function Example({ onSet }: {
  onSet: (badge: SidebarBadge) => Action | undefined
}) {
  const press = (badge: SidebarBadge) => async () => {
    await setBadge(badge)
    return onSet(badge)
  }
  return (
    <Stack gap="small">
      <HStack gap="small" wrap>
        <Button title="Badge of 3" onPress={press(3)} />
        <Button title="A dot" emphasis="secondary" onPress={press('dot')} />
        <Button title="No badge" emphasis="quiet" onPress={press(null)} />
      </HStack>
      <List>
        {entries.map((entry) => (
          <ListItem key={entry.id} id={entry.id} title={entry.title}
            subtitle={`opens ${entry.page}, when ${entry.when},`
              + ` order ${entry.order ?? 'as written'}`} />
        ))}
      </List>
    </Stack>
  )
}
// #endregion
