// #region example
import { songstress } from 'songstress/client'
import { changes } from './changes'

// Set at the top level of the client entry, it hears a setting saved on any
// page (Settings ▸ Extensions ▸ Playground is another one) while the app runs
// this code, and is taken back when the extension is switched off.
songstress.settings.onChange((change) => changes.getState().hear(change.key))
// #endregion
