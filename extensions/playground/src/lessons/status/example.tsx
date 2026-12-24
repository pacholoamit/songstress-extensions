// #region example
import { type Action, songstress } from 'songstress/client'
import { Button, HStack, Stack, Switch } from 'songstress/ui'
import { turn, useOn } from '../context/keys'

// Shown in this app in place of what the renderer answers, where the item
// shows, until null hands it back to the renderer.
const fromCode = () => songstress.ui.status.set('practice', {
  text: 'Set from code', icon: 'check', tone: 'success',
})
const handBack = () => songstress.ui.status.set('practice', null)

export function Example({ onSet }: {
  onSet: (set: boolean) => Action | undefined
}) {
  const shown = useOn('status')
  const press = (set: boolean) => async () => {
    await (set ? fromCode() : handBack())
    return onSet(set)
  }
  return (
    <Stack gap="small">
      <Switch label="Show the practice status" value={shown}
        onChange={(on) => turn('status', on)} />
      <HStack gap="small" wrap>
        <Button title="Set it from code" onPress={press(true)} />
        <Button title="Hand it back" emphasis="secondary"
          onPress={press(false)} />
      </HStack>
    </Stack>
  )
}
// #endregion
