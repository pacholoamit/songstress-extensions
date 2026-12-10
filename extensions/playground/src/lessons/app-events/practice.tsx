// The live part: what the app told, newest first, while this page is shown.
// The full player opened and closed meets the first row (two places heard:
// it opens over the page, which stays shown); a change of look, the second; a
// mark, the third. A listener set in a component lives while its page is
// shown, so what happens on another page is not heard here. The listeners
// are set once, so what they read of the rows met is held in a ref.

import { List, ListItem, Stack, Text, useRef, useState } from 'songstress/ui'
import { TryIt } from '../../kit/TryIt'
import type { PracticeProps } from '../../kit/types'
import { useAppEvents } from './example'

export function Practice({ meet, met }: PracticeProps) {
  const [heard, setHeard] = useState<readonly string[]>([])
  const opened = useRef(false)
  opened.current ||= met.includes(0)
  useAppEvents((hook, what) => {
    setHeard((was) => [`${hook}: ${what}`, ...was].slice(0, 6))
    if (hook === 'onNavigate' && what === 'the nowPlaying screen') opened.current = true
    else if (hook === 'onNavigate' && opened.current) meet(0)
    if (hook === 'onAppearanceChange') meet(1)
    if (hook === 'onFavorite') meet(2)
  })
  return (
    <TryIt>
      <Stack gap="medium">
        {heard.length === 0 ? (
          <Text key="quiet" tone="muted">
            Nothing heard yet
          </Text>
        ) : (
          <List key="heard" title="Heard">
            {heard.map((event, at) => (
              <ListItem key={`heard-${heard.length - at}`} id={`heard-${heard.length - at}`} title={event} />
            ))}
          </List>
        )}
        <Text style="caption" tone="muted">
          Light and dark: Settings ▸ Appearance, or your device’s own setting.
        </Text>
      </Stack>
    </TryIt>
  )
}
