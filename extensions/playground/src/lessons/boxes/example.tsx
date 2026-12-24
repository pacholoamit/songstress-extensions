// #region example
import type { GridBlock } from 'songstress'
import { Box, Glyph, Grid, Section, Stack, Text } from 'songstress/ui'

export type Variant = 'plain' | 'card' | 'inset'
export type Columns = NonNullable<GridBlock['columns']>
const FRIENDS = ['Prince', 'Reyna', 'Edward', 'JC', 'Pach']

export function Example({ variant, columns }: {
  variant: Variant
  columns: Columns
}) {
  return (
    <Stack gap="large">
      <Grid columns={columns} gap="small">
        {FRIENDS.map((name) => (
          <Box key={name} variant={variant} align="center" gap="xsmall">
            <Glyph name="person" tone="muted" />
            <Text style="heading">{name}</Text>
          </Box>
        ))}
      </Grid>
      <Section title="A section" footer="A line of help under the group.">
        <Text>Blocks under a title. On a phone, a section is a card.</Text>
      </Section>
    </Stack>
  )
}
// #endregion
