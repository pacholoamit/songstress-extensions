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
// was opened on (by id alone without library.read), or nothing.
type Opened = { id?: string; title?: string; name?: string } | undefined

// The item's command runs with that, and the menu's location.
songstress.commands.register<Opened>('menus-try', async (input, {
  userId, location,
}) => {
  const was = await songstress.storage.get<Tried>(KEY, { userId })
  const places = was?.places ?? []
  const last = input?.title ?? input?.name ?? input?.id ?? 'nothing'
  await songstress.storage.set(KEY, {
    places: location && !places.includes(location)
      ? [...places, location] : places,
    last,
  }, { userId })
  return { action: { type: 'toast', message: `From ${location}: ${last}` } }
})
// #endregion
