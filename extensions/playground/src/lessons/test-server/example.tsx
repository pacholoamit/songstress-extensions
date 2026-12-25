// #region example
import { Segmented, Stack, Text, useState } from 'songstress/ui'
import { TestCommand } from '../../kit/TestCommand'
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
      <TestCommand command={commandFor(part)} onCopy={() => onCopy?.(part)} />
    </Stack>
  )
}
// #endregion
