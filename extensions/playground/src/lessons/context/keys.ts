// The practice surfaces the Surfaces lessons turn on in this app: the
// practice sidebar entry, panels, a status item, menu items, an overlay, and
// the In-app views lesson's view in an overlay (its key is declared there).
// Each shows only while its context key is set (its `when` reads
// `ctx.<key>`), so Playground adds nothing to Songstress's screens unless a
// lesson turned it on. A key set by client code lives in this app's memory
// until Playground's code stops here; client code cannot read it back, so
// this store keeps what was set, for as long as the key itself lives.

import { songstress } from 'songstress/client'
import { createStore, useStore } from 'songstress/ui'

/** The keys of `contributes.context` a lesson turns on. */
export type PracticeKey = 'practice' | 'panels' | 'status' | 'menus' | 'overlay' | 'scope'

const practiceKeys = createStore<Record<PracticeKey, boolean>>({
  practice: false,
  panels: false,
  status: false,
  menus: false,
  overlay: false,
  scope: false,
})

// #region example
// A boolean key, set in this app only: true shows what its condition
// names; null puts back the declared default, false.
export async function turn(key: PracticeKey, on: boolean): Promise<void> {
  await songstress.ui.context.set(key, on ? true : null)
  practiceKeys.setState({ [key]: on })
}
// #endregion

/** Whether a practice surface is on in this app. */
export const useOn = (key: PracticeKey) => useStore(practiceKeys, (state) => state[key])
