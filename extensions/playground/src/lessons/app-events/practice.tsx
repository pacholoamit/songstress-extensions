// The live part: what the app told the lesson's listeners (client.ts) while
// "Hear every page" was on. They hear on every page, so the person opens an
// album and comes back: that meets the first row; a change of look, the
// second; a mark, the third.

import { Stack, Text, useEffect, useStore } from 'songstress/ui'
import { TryIt } from '../../kit/TryIt'
import type { PracticeProps } from '../../kit/types'
import { Example } from './example'
import { heard } from './heard'

export function Practice({ meet }: PracticeProps) {
  const events = useStore(heard, (state) => state.events)
  useEffect(() => {
    if (events.some((event) => event.hook === 'onNavigate' && event.what.startsWith('the album'))) meet(0)
    if (events.some((event) => event.hook === 'onAppearanceChange')) meet(1)
    if (events.some((event) => event.hook === 'onFavorite')) meet(2)
  }, [events])
  return (
    <TryIt>
      <Stack gap="medium">
        <Example />
        <Text style="caption" tone="muted">
          Light and dark: Settings ▸ Appearance, or your device’s own setting.
        </Text>
      </Stack>
    </TryIt>
  )
}
