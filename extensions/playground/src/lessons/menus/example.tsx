// #region example
import { MENU_LOCATIONS } from 'songstress/manifest'
import { Glyph, List, ListItem, Stack, Switch } from 'songstress/ui'
import manifest from '../../../songstress.json'
import { turn, useOn } from '../context/keys'

// Where Playground's manifest puts its practice item, of the eleven places
// MENU_LOCATIONS names. Each shows while ctx.menus is true in this app.
const menus: Record<string, { command: string }[]> = manifest.contributes.menus
const placed = (location: string) =>
  menus[location]?.some((item) => item.command === 'menus-try') ?? false

export function Example({ ran }: { ran: readonly string[] }) {
  const shown = useOn('menus')
  return (
    <Stack gap="small">
      <Switch label="Show the practice menus" value={shown}
        onChange={(on) => turn('menus', on)} />
      <List>
        {MENU_LOCATIONS.map((location) => (
          <ListItem key={location} id={location} title={location}
            subtitle={placed(location) ? 'Playground’s item is here'
              : 'No item of Playground’s here'}
            leading={<Glyph name="check"
              tone={ran.includes(location) ? 'success' : 'muted'} />} />
        ))}
      </List>
    </Stack>
  )
}
// #endregion
