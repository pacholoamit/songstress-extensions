// #region example
import { Button, HStack, Skeleton, Text, useStored } from 'songstress/ui'

// The part under test: a count kept for the member.
export function Counter({ onCount }: {
  // How Playground hears each press.
  onCount?: () => void
}) {
  const [count, setCount, loading] = useStored('lesson/mount', 0)
  if (loading) return <Skeleton shape="row" />
  return (
    <HStack gap="small" align="center" wrap>
      <Button title="Add one" icon="add" onPress={() => {
        setCount((was) => was + 1)
        onCount?.()
      }} />
      <Text>{`Counted ${count}`}</Text>
    </HStack>
  )
}
// #endregion

/** The command that runs its test, from the official repository's root. */
export const TEST_COMMAND = 'pnpm vitest run extensions/playground/src/lessons/mount/counter'
