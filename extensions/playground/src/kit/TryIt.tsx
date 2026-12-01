// "Try it": the live example in a card, the knobs that change it under the
// card (a card never holds a card), and the element the knobs describe, as code.

import { Box, HStack, Stack, Text, type UiNode } from 'songstress/ui'

export interface TryItProps {
  /** The live example. */
  readonly children: UiNode
  /** The controls that change it, labelled in words ("Emphasis", "Busy"). */
  readonly knobs?: UiNode
  /** What the knobs set, from propsLine(): `<Button emphasis="quiet" busy />`. */
  readonly line?: string
}

export function TryIt({ children, knobs, line }: TryItProps) {
  return (
    <Stack gap="medium">
      <Box variant="card">{children}</Box>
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
