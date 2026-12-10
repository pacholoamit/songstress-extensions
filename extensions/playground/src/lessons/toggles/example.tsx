// #region example
import type { Action } from 'songstress'
import { Checkbox, Stack, Switch, Text, useState } from 'songstress/ui'

export type Toggle = 'switch' | 'checkbox'

export function Example({ label, help, onToggle }: {
  label: string
  help?: string
  // How Playground hears each change.
  onToggle?: (which: Toggle, on: boolean) => Action | void
}) {
  const [send, setSend] = useState(false)
  const [loved, setLoved] = useState(false)
  return (
    <Stack gap="small">
      <Switch label={label} value={send} help={help}
        onChange={(on) => {
          setSend(on)
          return onToggle?.('switch', on)
        }} />
      <Checkbox label="Only loved songs" value={loved} disabled={!send}
        help={send ? undefined : 'Turn sending on first.'}
        onChange={(on) => {
          setLoved(on)
          return onToggle?.('checkbox', on)
        }} />
      <Text tone="muted">
        {!send ? 'Nothing is sent'
          : loved ? 'Loved songs are sent' : 'Every song is sent'}
      </Text>
    </Stack>
  )
}
// #endregion
