// #region example
import type { Action, Emphasis } from 'songstress'
import {
  Button, confirmed, HStack, IconButton, Stack, Text, useState,
} from 'songstress/ui'

export function Example({ title, emphasis, busy, disabled, onCount }: {
  title: string
  emphasis: Emphasis
  busy: boolean
  disabled: boolean
  // How Playground hears the count, as a parent hears a child.
  onCount?: (count: number) => Action | void
}) {
  const [count, setCount] = useState(0)
  const change = (next: number) => {
    setCount(next)
    return onCount?.(next)
  }
  return (
    <Stack gap="small">
      <HStack gap="small" align="center" wrap>
        <Button title={title} icon="add" emphasis={emphasis} busy={busy}
          disabled={disabled} onPress={() => change(count + 1)} />
        <IconButton icon="refresh" label="Start again"
          disabled={count === 0}
          onPress={confirmed(
            { title: 'Start again from 0?', confirm: 'Start again',
              destructive: true },
            () => change(0),
          )} />
      </HStack>
      <Text tone="muted">
        {count === 1 ? 'Pressed once' : `Pressed ${count} times`}
      </Text>
    </Stack>
  )
}
// #endregion
