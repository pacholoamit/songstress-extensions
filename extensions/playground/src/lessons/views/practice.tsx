// The live part: the scope view opened and posted to, what its button kept
// through Playground's server command, and a style weighed as an app weighs
// a view's. A press of the view's button meets the first row; a post the
// view heard, open in its overlay beside the page, the second; a style an
// app refuses the third.

import { Stack, Text, TextInput, useEffect, useState, useStored } from 'songstress/ui'
import { scratchKey } from '../../kit/reset'
import { TryIt } from '../../kit/TryIt'
import type { PracticeProps } from '../../kit/types'
import { Example } from './example'
import type { Pinged } from './server'
import { weigh } from './weigh'

export function Practice({ meet }: PracticeProps) {
  const [pinged] = useStored<Pinged | null>(scratchKey('views'), null)
  const [css, setCss] = useState('input { color: var(--songstress-text) }')
  useEffect(() => {
    if (pinged) meet(0)
  }, [pinged])
  const onStyle = (next: string) => {
    setCss(next)
    return weigh(next).startsWith('Refused') ? meet(2) : undefined
  }
  const knobs = <TextInput label="A style" value={css} onChange={onStyle} />
  return (
    <TryIt knobs={knobs}>
      <Stack gap="small">
        <Example onHeard={(heard) => (heard ? meet(1) : undefined)} />
        <Text tone="muted">{pinged ? `The view told Playground ${pinged.pings === 1 ? 'once' : `${pinged.pings} times`}` : 'The view has not told Playground yet'}</Text>
        <Text>{weigh(css)}</Text>
      </Stack>
    </TryIt>
  )
}
