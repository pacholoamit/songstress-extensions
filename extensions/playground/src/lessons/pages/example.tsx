// #region example
import { songstress, type Destination } from 'songstress/client'
import { Button, HStack, Stack, Text, useStored } from 'songstress/ui'
import type { Seen } from './seen'

// Where both buttons go: the page "screen", with params its renderer reads.
// { library: 'album', id } would go to Songstress's own page of an album.
const screen = (as: string): Destination =>
  ({ page: 'screen', params: { lesson: 'pages', as } })

export function Example() {
  // What the page's renderer kept of what it was told (the Server tab).
  const [seen] = useStored<Seen | null>('lesson/pages', null)
  return (
    <Stack gap="small">
      <HStack gap="small" wrap>
        {/* An action: the app opens the page when the button is pressed. */}
        <Button title="Open as a page" icon="list" onPress={{
          type: 'navigate', to: screen('page'),
        }} />
        {/* Code: ui.navigate goes only after a press of the extension's. */}
        <Button title="Open as a sheet" emphasis="secondary" onPress={
          () => songstress.ui.navigate(screen('sheet'), { present: 'sheet' })
        } />
      </HStack>
      <Text tone="muted">{seen?.as
        ? `The renderer was opened as: ${seen.as.join(', ')}`
        : 'The renderer has not been asked yet'}</Text>
    </Stack>
  )
}
// #endregion
