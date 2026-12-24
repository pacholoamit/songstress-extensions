// #region example
import type { Action } from 'songstress/client'
import { Button, Segmented, Stack, Text, useState } from 'songstress/ui'
import { commandFor, type Part, TESTS } from './tests'

export function Example({ onCopy }: { onCopy?: (part: Part) => void }) {
  const [part, setPart] = useState<Part>('job')
  return (
    <Stack gap="small">
      <Segmented label="Part" value={part}
        options={[{ value: 'job', title: 'A job' },
          { value: 'route', title: 'A route' }]}
        onChange={(value) => setPart(value as Part)} />
      <Text>{`It ${TESTS[part]}.`}</Text>
      <Text style="code">{commandFor(part)}</Text>
      <Button title="Copy the test’s command" icon="copy"
        onPress={(): Action => {
          onCopy?.(part)
          return { type: 'copy', text: commandFor(part) }
        }} />
    </Stack>
  )
}
// #endregion
