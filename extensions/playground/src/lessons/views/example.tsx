// #region example
import { type Action, songstress } from 'songstress/client'
import { Button, HStack, Stack, Switch, Text, useState } from 'songstress/ui'
import { turn, useOn } from '../context/keys'

// Inside the app where it draws in-app views, as a page of its own; in the
// browser elsewhere.
const open: Action = { type: 'navigate', to: { view: 'scope' } }

export function Example({ onHeard }: {
  onHeard: (heard: boolean) => Action | undefined
}) {
  const [posts, setPosts] = useState(0)
  const [heard, setHeard] = useState<boolean | null>(null)
  // Its overlay (overlays[].view) holds it open beside this page.
  const inOverlay = useOn('scope')
  const post = async () => {
    // True when an open view of that id heard it; false when none is open.
    const now = await songstress.ui.views.post('scope', { posts: posts + 1 })
    setPosts(posts + 1)
    setHeard(now)
    return onHeard(now)
  }
  return (
    <Stack gap="small">
      <Switch label="Draw it in an overlay" value={inOverlay}
        onChange={(next) => turn('scope', next)} />
      <HStack gap="small" wrap>
        <Button title="Open the view" onPress={open} />
        <Button title="Post to it" emphasis="secondary" onPress={post} />
      </HStack>
      {heard === null ? null : <Text tone="muted">
        {heard ? 'The view heard it' : 'No view is open to hear it'}</Text>}
    </Stack>
  )
}
// #endregion
