/** @jsxImportSource songstress/ui/server */
import { songstress } from 'songstress/server'
import { Section, Stack, Switch, Text } from 'songstress/ui'

const KEY = 'lesson/server-once'

// What the command keeps: the value it last ran with, and its runs.
interface Kept {
  value: boolean
  runs: number
}

// Drawn once on the server, with its first values: no state, no effect.
// Its handlers are actions; a function here is refused.
songstress.ui.pages.register('server-once', async ({ userId }) => {
  const kept = await songstress.storage.get<Kept>(KEY, { userId })
  return (
    <Section title="On the server">
      <Stack gap="small">
        <Switch label="Loud, on the server" value={kept?.value ?? false}
          onChange={{ type: 'invoke', command: 'server-once-switch' }} />
        <Text tone="muted">{`Runs of the command: ${kept?.runs ?? 0}`}</Text>
      </Stack>
    </Section>
  )
})

// The value the person chose arrives as input.value.
songstress.commands.register<{ value: boolean }>(
  'server-once-switch',
  async (input, { userId, client }) => {
    const was = await songstress.storage.get<Kept>(KEY, { userId })
    const runs = (was?.runs ?? 0) + 1
    await songstress.storage.set(KEY, { value: input.value, runs }, { userId })
    // The app draws this page again once the command ends; an app older
    // than API 0.1.17 does only when told.
    if (!client?.capabilities.redraws) {
      await songstress.ui.refresh({ page: 'server-once' }, { userId })
    }
    // A page under it that the server draws (the guide's) is told.
    await songstress.ui.refresh({ page: 'guide-lesson' }, { userId })
  },
)
