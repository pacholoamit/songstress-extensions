// #region example
import { type Action, songstress } from 'songstress/client'
import { Button, HStack, Stack, Switch } from 'songstress/ui'
import { turn, useOn } from '../context/keys'

// Code's word on whether the overlay shows in this app. The person places
// it, and hides it with an Undo; code never shows one the person hid.
export function Example({ onShown }: {
  onShown: (shown: boolean) => Action | undefined
}) {
  const on = useOn('overlay')
  const press = (shown: boolean) => async () => {
    await (shown ? songstress.ui.overlays.show('practice')
      : songstress.ui.overlays.hide('practice'))
    return onShown(shown)
  }
  return (
    <Stack gap="small">
      <Switch label="Turn on the practice overlay" value={on}
        onChange={(next) => turn('overlay', next)} />
      <HStack gap="small" wrap>
        <Button title="Hide it from code" emphasis="secondary"
          onPress={press(false)} />
        <Button title="Show it from code" onPress={press(true)} />
      </HStack>
    </Stack>
  )
}
// #endregion
