// #region example
import { songstress, type Action } from 'songstress/client'
import {
  Button, HStack, Slider, Stack, Text, useState, useStored,
} from 'songstress/ui'

// What the command keeps of its last run (the Server tab).
export interface Ran {
  sum: number
  source: string
}
export function Example({ onValue }: {
  // How Playground hears the value come back.
  onValue?: (sum: number) => Action | undefined
}) {
  const [a, setA] = useState(3)
  const [b, setB] = useState(4)
  const [value, setValue] = useState<number | null>(null)
  const [ran] = useStored<Ran | null>('lesson/commands', null)
  const add = async () => {
    // Runs on the server, and resolves to the value its handler left.
    const sum = await songstress.commands.execute<number>(
      'commands-add', { a, b })
    setValue(sum ?? null)
    return onValue?.(sum ?? 0)
  }
  return (
    <Stack gap="small">
      {/* A phone's slider says a float: round what you send. */}
      <Slider label="First number" value={a} minimum={0} maximum={10}
        step={1} onChange={(next) => setA(Math.round(next))} />
      <Slider label="Second number" value={b} minimum={0} maximum={10}
        step={1} onChange={(next) => setB(Math.round(next))} />
      <HStack gap="small" wrap>
        <Button title="Add from code" icon="server" onPress={add} />
        <Button title="Add by an action" emphasis="secondary" onPress={{
          type: 'invoke', command: 'commands-add', input: { a, b },
        }} />
      </HStack>
      <Text tone="muted">{value === null ? 'No value back yet'
        : `Code got the value ${value}`}</Text>
      <Text tone="muted">{ran ? `Last run: ${ran.sum}, source "${ran.source}"`
        : 'The command has not run yet'}</Text>
    </Stack>
  )
}
// #endregion
