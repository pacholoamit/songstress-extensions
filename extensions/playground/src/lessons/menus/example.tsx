// #region example
import { MENU_LOCATIONS } from 'songstress/manifest'
import { Glyph, List, ListItem, Stack, Switch } from 'songstress/ui'
import { turn, useOn } from '../context/keys'

// The practice items show while ctx.menus is true in this app. The list is
// every place an item may stand: the eleven keys of "menus".
export function Example({ ran }: { ran: readonly string[] }) {
  const shown = useOn('menus')
  return (
    <Stack gap="small">
      <Switch label="Show the practice menus" value={shown}
        onChange={(on) => turn('menus', on)} />
      <List>
        {MENU_LOCATIONS.map((location) => (
          <ListItem key={location} id={location} title={location}
            leading={<Glyph name="check"
              tone={ran.includes(location) ? 'success' : 'muted'} />} />
        ))}
      </List>
    </Stack>
  )
}
// #endregion
