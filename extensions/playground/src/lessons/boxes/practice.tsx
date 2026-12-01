// The live part: the grid of boxes, with a knob for the boxes' variant and one
// for the grid's columns. It stands outside the kit's TryIt card on purpose: a
// card never holds a card, so inside one `card` would draw plain and the
// lesson could not show it. The knobs sit under it as TryIt places them.

import { HStack, Segmented, Select, Stack, Text, useEffect, useState } from 'songstress/ui'
import { propsLine } from '../../kit/propsLine'
import type { PracticeProps } from '../../kit/types'
import { type Columns, Example, type Variant } from './example'

const VARIANTS: readonly Variant[] = ['plain', 'card', 'inset']
const COLUMNS: readonly Columns[] = ['auto', 2, 3, 4, 5, 6]
const SAID = ['', 'One', 'Two', 'All three'] as const

export function Practice({ meet, note }: PracticeProps) {
  const [variant, setVariant] = useState<Variant>('inset')
  const [columns, setColumns] = useState<Columns>('auto')
  const [variants, setVariants] = useState<readonly Variant[]>(['inset'])
  const [counts, setCounts] = useState<readonly number[]>([])
  useEffect(() => note(0, `${SAID[variants.length]} of three variants seen`), [variants.length])
  useEffect(() => {
    if (counts.length > 0) note(1, counts.length === 1 ? 'One of two column counts tried' : 'Two column counts tried')
  }, [counts.length])

  const pickVariant = (value: string) => {
    const now = variants.includes(value as Variant) ? variants : [...variants, value as Variant]
    setVariant(value as Variant)
    setVariants(now)
    return now.length === VARIANTS.length ? meet(0) : undefined
  }
  const pickColumns = (value: string) => {
    const chosen = value === 'auto' ? 'auto' : (Number(value) as Columns)
    const now = typeof chosen === 'number' && !counts.includes(chosen) ? [...counts, chosen] : counts
    setColumns(chosen)
    setCounts(now)
    return now.length >= 2 ? meet(1) : undefined
  }
  return (
    <Stack gap="medium">
      <Example variant={variant} columns={columns} />
      <Stack gap="small">
        <HStack gap="medium" wrap align="end">
          <Segmented label="Variant" value={variant} options={VARIANTS.map((value) => ({ value, title: value }))} onChange={pickVariant} />
          <Select label="Columns" value={String(columns)} options={COLUMNS.map((value) => ({ value: String(value), title: String(value) }))} onChange={pickColumns} />
        </HStack>
        <Text style="code">{`As set now: ${[propsLine('Grid', { columns }), propsLine('Box', { variant })].join(' ')}`}</Text>
      </Stack>
    </Stack>
  )
}
