// #region example
import type { MarkedItem, Place } from 'songstress/client'
import { songstress } from 'songstress/client'
import { useEffect } from 'songstress/ui'

// A place by kind and id: never what a person typed, never another
// extension's page.
export const placeOf = (place: Place) =>
  'library' in place ? `the ${place.library} ${place.id}`
    : 'page' in place ? `this extension's page ${place.page}`
      : `the ${place.screen} screen`

const nameOf = (item: MarkedItem) => item.type === 'song' ? item.song.title
  : item.type === 'album' ? item.album.name : item.artist.name

export type Heard = (hook: string, what: string) => void

// Each observes and blocks nothing; the app holds each to a rate.
export function useAppEvents(heard: Heard) {
  useEffect(() => {
    const { hooks } = songstress
    const listening = [
      hooks.onNavigate((place) => heard('onNavigate', placeOf(place))),
      hooks.onAppearanceChange((look) =>
        heard('onAppearanceChange', `${look.theme}, ${look.scheme}`)),
      hooks.onVisibilityChange((front) =>
        heard('onVisibilityChange', front ? 'in front' : 'behind')),
      hooks.onConnectionChange((online) =>
        heard('onConnectionChange', online ? 'server found' : 'server lost')),
      // A mark the member made in this app.
      hooks.onFavorite((item, mark) => heard('onFavorite',
        `${nameOf(item)} ${mark.favorite ? 'marked' : 'unmarked'}`)),
    ]
    return () => listening.forEach((one) => one.dispose())
  }, [])
}
// #endregion
