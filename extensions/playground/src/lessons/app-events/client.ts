// #region example
import { songstress, type MarkedItem, type Place } from 'songstress/client'
import { hear } from './heard'

// A place by kind and id: never what a person typed, never another
// extension's page.
const placeOf = (place: Place) =>
  'library' in place ? `the ${place.library} ${place.id}`
    : 'page' in place ? `this extension's page ${place.page}`
      : `the ${place.screen} screen`

const nameOf = (item: MarkedItem) => item.type === 'song' ? item.song.title
  : item.type === 'album' ? item.album.name : item.artist.name

// Set at the top level of the client entry, they hear on every page while
// the app runs this code, and are taken back when the extension is switched
// off. Each observes and blocks nothing; the app holds each to a rate.
const { hooks } = songstress

hooks.onNavigate((place) => hear('onNavigate', placeOf(place)))
hooks.onAppearanceChange((look) =>
  hear('onAppearanceChange', `${look.theme}, ${look.scheme}`))
hooks.onVisibilityChange((front) =>
  hear('onVisibilityChange', front ? 'in front' : 'behind'))
hooks.onConnectionChange((online) =>
  hear('onConnectionChange', online ? 'server found' : 'server lost'))
// A mark the member made in this app.
hooks.onFavorite((item, mark) => hear('onFavorite',
  `${nameOf(item)} ${mark.favorite ? 'marked' : 'unmarked'}`))
// #endregion
