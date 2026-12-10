// #region example
import type { Look } from 'songstress/client'
import { Stack, Text, useStore } from 'songstress/ui'
import { looks } from './looks'

// Playground's practice theme, as the hook names it: an extension's
// theme is "<extension>/<theme>", Songstress's own is "songstress".
export const PRACTICE = 'songstress.playground/playground'

const nameOf = (look: Look) => look.theme === PRACTICE ? 'Playground'
  : look.theme === 'songstress' ? 'Songstress’s own look' : look.theme

// The look client.ts heard last: the page reads it from a store.
export function Example() {
  const look = useStore(looks, (state) => state.events[0])
  return (
    <Stack gap="small">
      <Text style="heading">{look ? `Showing ${nameOf(look)}, ${look.scheme}`
        : 'Waiting for a change of look'}</Text>
      <Text tone="muted">Pick a theme in Settings ▸ Appearance.</Text>
    </Stack>
  )
}
// #endregion
