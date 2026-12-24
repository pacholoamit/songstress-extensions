// #region example
import { songstress, type Action } from 'songstress/client'
import { Button, Stack, Text, useState } from 'songstress/ui'

const read = async () =>
  (await songstress.storage.get<number>('sandbox/count')) ?? 0

export function Count({ onExact }: { onExact?: () => Action | void }) {
  const [said, setSaid] = useState('Not counted yet')
  const twice = async () => {
    const before = await read()
    // Two additions in the same instant, each run on the server.
    await Promise.all([1, 2].map(() =>
      songstress.commands.execute('storage-add')))
    const after = await read()
    setSaid(`Up by ${after - before}, from ${before} to ${after}`)
    return after - before === 2 ? onExact?.() : undefined
  }
  return (
    <Stack gap="small">
      <Button title="Add one twice at once" icon="add" onPress={twice} />
      <Text tone="muted">{said}</Text>
    </Stack>
  )
}
// #endregion
