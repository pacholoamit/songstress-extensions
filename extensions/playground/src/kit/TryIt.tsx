// "Try it": the live example in a card, the knobs that change it under the
// card (a card never holds a card), and the element the knobs describe, as code.
// An example that draws a card itself (the Boxes lesson's) stands `plain`,
// with no card around it.

import { Box, HStack, Stack, Text, type UiNode } from 'songstress/ui'

export interface TryItProps {
  /** The live example. */
  readonly children: UiNode
  /** The controls that change it, labelled in words ("Emphasis", "Busy"). */
  readonly knobs?: UiNode
  /** What the knobs set, from propsLine(): `<Button emphasis="quiet" busy />`. */
  readonly line?: string
  /** The example stands on its own, in no card: for an example that draws a card itself. */
  readonly plain?: boolean
}

export function TryIt({ children, knobs, line, plain = false }: TryItProps) {
  return (
    <Stack gap="medium">
      <Box key="example" variant={plain ? 'plain' : 'card'}>
        {children}
      </Box>
      {knobs || line ? (
        <Stack gap="small">
          {knobs ? (
            <HStack gap="medium" wrap align="end">
              {knobs}
            </HStack>
          ) : null}
          {line ? <Text style="code">{`As set now: ${line}`}</Text> : null}
        </Stack>
      ) : null}
    </Stack>
  )
}
