// #region example
import { songstress, type Action } from 'songstress/client'
import { Button, Stack, Text, TextInput, useState } from 'songstress/ui'
import { greetingOf, TEST_WELCOME } from './greet'

export function Example({ onRun }: { onRun?: () => Action | void }) {
  const [name, setName] = useState('')
  const [answer, setAnswer] = useState<string | null>(null)
  // The command the test runs on the mock host, run here for real.
  const run = async () => {
    const text = await songstress.commands.execute<string>(
      'mock-host-greet', { name })
    setAnswer(text ?? null)
    return onRun?.()
  }
  const expected = greetingOf(TEST_WELCOME, name)
  return (
    <Stack gap="small">
      <TextInput label="A name" value={name} placeholder="Ana"
        onChange={setName} />
      <Button title="Run the command" icon="server" onPress={run} />
      <Text>{answer === null ? 'Not run yet' : `It answered "${answer}"`}</Text>
      <Text tone="muted">
        {`With "${TEST_WELCOME}" set, the test expects "${expected}"`}
      </Text>
    </Stack>
  )
}
// #endregion
