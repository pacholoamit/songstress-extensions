// #region example
import type { Space, Width } from 'songstress'
import type { ALIGNS, JUSTIFIES } from 'songstress/ui'
import {
  Badge, Box, Button, Divider, HStack, Spacer, Stack, Text,
} from 'songstress/ui'

export type Align = (typeof ALIGNS)[number]
export type Justify = (typeof JUSTIFIES)[number]
const FRIENDS = ['Prince', 'Reyna', 'Edward', 'JC', 'Pach']

export function Example({ gap, align, justify, wrap, width }: {
  gap: Space
  align: Align
  justify: Justify
  wrap: boolean
  width: Width
}) {
  return (
    <Stack gap="medium">
      <HStack gap={gap} align={align} justify={justify} wrap={wrap}>
        <Box variant="inset" gap="none">
          <Text>Two</Text>
          <Text>lines</Text>
        </Box>
        {FRIENDS.map((name) => <Badge key={name}>{name}</Badge>)}
      </HStack>
      <Divider />
      <HStack align="center">
        <Text>A spacer that grows</Text>
        <Spacer grow />
        <Badge tone="accent">pushes this to the end</Badge>
      </HStack>
      <Button title="As wide as width says" width={width}
        onPress={{ type: 'toast', message: `width="${width}"` }} />
    </Stack>
  )
}
// #endregion
