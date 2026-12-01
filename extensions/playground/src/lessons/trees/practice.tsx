// The live part: the tree, whose "Shared with you" node has nodes that come
// only once it is opened. Its nodes asked for meets the first row; a press on
// a song's node the second. A tree has no knobs: what changes it is opening
// and closing its nodes, which the app keeps.

import { useState } from 'songstress/ui'
import { propsLine } from '../../kit/propsLine'
import { TryIt } from '../../kit/TryIt'
import type { PracticeProps } from '../../kit/types'
import { Example } from './example'

export function Practice({ meet, note }: PracticeProps) {
  const [pressed, setPressed] = useState('First light')
  return (
    <TryIt line={propsLine('TreeItem', { id: pressed, title: pressed })}>
      <Example
        onAsked={() => {
          note(0, 'Its nodes were asked for')
          return meet(0)
        }}
        onPress={(title) => {
          setPressed(title)
          return meet(1)
        }}
      />
    </TryIt>
  )
}
