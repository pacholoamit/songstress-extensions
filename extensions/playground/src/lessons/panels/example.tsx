// #region example
import { PANEL_LOCATIONS } from 'songstress/manifest'
import { Glyph, List, ListItem, Stack, Switch } from 'songstress/ui'
import { turn, useOn } from '../context/keys'

// The practice panels show while ctx.panels is true in this app; the list
// is where each was drawn, by location, and what its renderer was told.
export function Example({ drawn }: { drawn: Record<string, string> }) {
  const shown = useOn('panels')
  return (
    <Stack gap="small">
      <Switch label="Show the practice panels" value={shown}
        onChange={(on) => turn('panels', on)} />
      <List>
        {PANEL_LOCATIONS.map((location) => (
          <ListItem key={location} id={location} title={location}
            subtitle={drawn[location] === undefined ? 'Not drawn yet'
              : `Told ${drawn[location]}`}
            leading={<Glyph name="check"
              tone={location in drawn ? 'success' : 'muted'} />} />
        ))}
      </List>
    </Stack>
  )
}
// #endregion
