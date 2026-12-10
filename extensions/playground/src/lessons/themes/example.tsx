// #region example
import { songstress, type Look } from 'songstress/client'
import { Stack, Text, useEffect, useState } from 'songstress/ui'

// Playground's practice theme, as the hook names it: an extension's
// theme is "<extension>/<theme>", Songstress's own is "songstress".
export const PRACTICE = 'songstress.playground/playground'

const nameOf = (look: Look) => look.theme === PRACTICE ? 'Playground'
  : look.theme === 'songstress' ? 'Songstress’s own look' : look.theme

export function Example({ onLook }: { onLook?: (look: Look) => void }) {
  const [look, setLook] = useState<Look | null>(null)
  useEffect(() => {
    // Told when the app turns dark or light, or another theme comes on.
    const told = songstress.hooks.onAppearanceChange((now) => {
      setLook(now)
      onLook?.(now)
    })
    return () => told.dispose()
  }, [])
  return (
    <Stack gap="small">
      <Text style="heading">{look ? `Showing ${nameOf(look)}, ${look.scheme}`
        : 'Waiting for a change of look'}</Text>
      <Text tone="muted">Pick a theme in Settings ▸ Appearance.</Text>
    </Stack>
  )
}
// #endregion
