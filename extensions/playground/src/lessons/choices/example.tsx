// #region example
import type { Action } from 'songstress'
import {
  HStack, Menu, MenuOption, Segmented, Select, Stack, Text, useState,
} from 'songstress/ui'

const option = (title: string) => ({ value: title.toLowerCase(), title })
const PERIODS = ['Week', 'Month', 'Year'].map(option)
const ORDERS = ['Most played', 'Last played', 'Title', 'Artist'].map(option)
export type Chosen = 'period' | 'order' | 'menu'

export function Example({ first, disabled, onChoose }: {
  first?: string
  disabled: boolean
  // How Playground hears each choice.
  onChoose?: (which: Chosen) => Action | void
}) {
  const [period, setPeriod] = useState('month')
  const [order, setOrder] = useState(first)
  const [pinned, setPinned] = useState(false)
  const by = order ? `, by ${order}` : ''
  const choose = (which: Chosen, keep: () => void) => {
    keep()
    return onChoose?.(which)
  }
  return (
    <Stack gap="small">
      <Segmented label="Period" options={PERIODS} value={period}
        onChange={(value) => choose('period', () => setPeriod(value))} />
      <HStack gap="small" align="end" wrap>
        <Select label="Order" options={ORDERS} value={order}
          placeholder="Choose an order" disabled={disabled}
          onChange={(value) => choose('order', () => setOrder(value))} />
        <Menu title="More" icon="list">
          <MenuOption title={pinned ? 'Unpin' : 'Pin to the top'} icon="star"
            onSelect={() => choose('menu', () => setPinned(!pinned))} />
          <MenuOption title="Hide this list" icon="trash" destructive
            onSelect={() => onChoose?.('menu')} />
        </Menu>
      </HStack>
      <Text tone="muted">{`Your top songs of the ${period}${by}`}</Text>
      {pinned ? <Text tone="muted">Pinned to the top of the page</Text> : null}
    </Stack>
  )
}
// #endregion
