// #region example
import { type Action, API_VERSION } from 'songstress'
import { validateManifest } from 'songstress/manifest'
import { Stack, Switch, Text, TextInput } from 'songstress/ui'
import { turn, useOn } from './keys'

// A small manifest: a context key, and a sidebar entry under a condition.
const entryUnder = (when: string) => ({
  manifestVersion: 1,
  id: 'pach.night-light',
  name: 'Night light',
  version: '1.0.0',
  description: 'Shows its page only when asked to.',
  engines: { songstress: `^${API_VERSION}` },
  entry: { client: 'dist/client.js' },
  contributes: {
    context: [{ key: 'practice', type: 'boolean' }],
    pages: [{ id: 'night', title: 'Night', render: 'client' }],
    sidebar: [{ id: 'night', title: 'Night', page: 'night', when }],
  },
})

// What the validator says of the condition: nothing when an app reads it.
export const refusals = (when: string) => {
  const result = validateManifest(entryUnder(when))
  return result.valid ? [] : result.issues.map((issue) => issue.code)
}

export function Example({ when, onWhen }: {
  when: string
  onWhen: (when: string) => Action | undefined
}) {
  const refused = refusals(when)
  const shown = useOn('practice')
  return (
    <Stack gap="small">
      <TextInput label="A condition" value={when} onChange={onWhen} />
      <Text tone={refused.length > 0 ? 'danger' : 'success'}>
        {refused.length > 0 ? `Refused: ${refused.join(', ')}`
          : 'The validator takes it'}
      </Text>
      <Switch label="Show the practice entry" value={shown}
        onChange={(on) => turn('practice', on)} />
    </Stack>
  )
}
// #endregion
