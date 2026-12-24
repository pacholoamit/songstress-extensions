// #region example
import { songstress } from 'songstress/client'
import { looks } from './looks'

// Set at the top level of the client entry, it hears a look picked on any
// page (Settings ▸ Appearance is another one) until the extension is
// switched off. Told when the app turns dark or light, or another theme
// comes on.
songstress.hooks.onAppearanceChange((look) => looks.getState().hear(look))
// #endregion
