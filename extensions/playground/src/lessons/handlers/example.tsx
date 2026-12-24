// #region example
import type { Action } from 'songstress'
import {
  Skeleton, Stack, Switch, Text, useState, useStored, withValue,
} from 'songstress/ui'

// An action: the app runs the command (the Server tab), the value joined
// into its input as input.value.
const LOUD: Action = {
  type: 'invoke', command: 'handlers-echo', input: { knob: 'loud' },
}

// What the command keeps for you (see Kept and live, in State).
export interface Heard {
  loud: boolean
  input: unknown
}

export function Example({ onFunction }: {
  // How Playground hears the function run.
  onFunction?: () => Action | void
}) {
  const [bright, setBright] = useState(false)
  const [said, setSaid] = useState('')
  const [heard, , loading] = useStored<Heard | null>('lesson/handlers', null)
  const loud = heard?.loud ?? false
  if (loading) return <Skeleton shape="row" count={2} />
  return (
    <Stack gap="small">
      <Switch label="Bright, by a function" value={bright}
        onChange={(value) => {
          setBright(value)
          setSaid(`The function got ${value}`)
          return onFunction?.()
        }} />
      <Switch label="Loud, by an action" value={loud} onChange={LOUD} />
      <Text style="code">{JSON.stringify(withValue(LOUD, !loud))}</Text>
      <Text tone="muted">{said || 'The function has heard nothing yet'}</Text>
      <Text tone="muted">
        {heard ? `The command got ${JSON.stringify(heard.input)}`
          : 'The command has heard nothing yet'}
      </Text>
    </Stack>
  )
}
// #endregion
