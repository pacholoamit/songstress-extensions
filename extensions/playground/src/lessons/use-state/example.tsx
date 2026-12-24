// #region example
import type { Action } from 'songstress'
import {
  Button, HStack, Stack, Switch, Text, useReducer, useRef, useState,
} from 'songstress/ui'

// A count, and what it was before each change, so one can be undone.
type Count = { now: number; before: number[] }
export type Change = 'add' | 'undo'

// A reducer: the state after a change, from the state before it.
export function counted({ now, before }: Count, change: Change): Count {
  if (change === 'add') return { now: now + 1, before: [...before, now] }
  const last = before.at(-1)
  if (last === undefined) return { now, before }
  return { now: last, before: before.slice(0, -1) }
}

export function Example({ onCount }: {
  // How Playground hears the count change.
  onCount?: (now: number, change: Change) => Action | void
}) {
  const [count, change] = useReducer(counted, { now: 0, before: [] })
  const [history, setHistory] = useState(false)
  // A ref keeps a value between draws, and changing it draws nothing.
  const draws = useRef(0)
  draws.current += 1
  const press = (what: Change) => {
    change(what)
    return onCount?.(counted(count, what).now, what)
  }
  return (
    <Stack gap="small">
      <Text style="title">{String(count.now)}</Text>
      <HStack gap="small" wrap>
        <Button title="Add one" icon="add" onPress={() => press('add')} />
        <Button title="Undo" emphasis="quiet" onPress={() => press('undo')}
          disabled={count.before.length === 0} />
      </HStack>
      <Switch label="Show the history" value={history} onChange={setHistory} />
      {history ? <Text tone="muted">{count.before.join(', ')}</Text> : null}
      <Text style="caption" tone="muted">{`Drawn ${draws.current} times`}</Text>
    </Stack>
  )
}
// #endregion
