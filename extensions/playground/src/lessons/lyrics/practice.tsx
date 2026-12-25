// The live part: the lyrics of the song playing, read from the library, and
// the line sung now, told by the app. Synced lyrics read meet the first row;
// a line told, the second. Playground never starts a song: the member plays
// one with Songstress's own controls.

import { TryIt } from '../../kit/TryIt'
import type { PracticeProps } from '../../kit/types'
import { Example } from './example'

export function Practice({ meet, note }: PracticeProps) {
  return (
    <TryIt>
      <Example
        onRead={(lyrics) => {
          note(0, lyrics?.synced ? '' : lyrics ? 'These lyrics are plain: try another song' : 'This song has none: try another')
          if (lyrics?.synced) meet(0)
        }}
        onSung={() => meet(1)}
      />
    </TryIt>
  )
}
