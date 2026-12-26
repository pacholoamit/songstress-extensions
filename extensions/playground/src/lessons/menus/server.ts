import { type MenuLocation, songstress } from 'songstress/server'

/** What the practice item kept: the places it ran from, and what the last
 * was opened on. */
export interface Tried {
  places: MenuLocation[]
  last?: string
}

const KEY = 'lesson/menus'

// #region example
// What a menu hands its item: the song, album, artist, playlist or genre it
// was opened on, whole or by its id alone; nothing from the sidebar's.
type Opened = { id?: string; title?: string; name?: string } | null | undefined

// The item's command runs with that, the menu's location, and its kind, so
// one command stands in every menu.
songstress.commands.register<Opened>('menus-try', async (input, {
  userId, location, kind,
}) => {
  // Of a kind, and yet nothing: the library no longer holds it.
  if (kind && !input) {
    return { action: { type: 'toast', message: 'No longer in the library' } }
  }
  const was = await songstress.storage.get<Tried>(KEY, { userId })
  const places = was?.places ?? []
  const last = input?.title ?? input?.name ?? input?.id ?? 'nothing'
  await songstress.storage.set(KEY, {
    places: location && !places.includes(location)
      ? [...places, location] : places,
    last,
  }, { userId })
  const what = kind ? `${kind} ${last}` : last
  return { action: { type: 'toast', message: `From ${location}: ${what}` } }
})
// #endregion
