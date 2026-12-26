import { type PanelContext, songstress } from 'songstress/server'

/** Where the practice panels were drawn, and what each was told there. */
export type Drawn = Record<string, string>

const KEY = 'lesson/panels'

/** Keeps what a panel was told, written only when it is new. */
async function keep(userId: string, location: string, told: string) {
  const was = (await songstress.storage.get<Drawn>(KEY, { userId })) ?? {}
  if (was[location] === told) return
  await songstress.storage.set(KEY, { ...was, [location]: told }, { userId })
}

// #region example
// What a panel is told: the album or the artist of the page, with
// library.read; its playlist, whole or by its id alone; in the player, the
// song playing, with the member's yes to listening.read.
const told = ({ song, album, artist, playlist }: PanelContext) => {
  if (song) return song.title
  if (album) return album.name
  if (artist) return artist.name
  if (playlist) return 'name' in playlist ? playlist.name : playlist.id
  return 'nothing'
}

// One renderer for the five practice panels, each declared at its location.
for (const location of ['home', 'now-playing', 'album', 'artist', 'playlist']) {
  songstress.ui.panels.register(`practice-${location}`, async (context) => {
    await keep(context.userId, location, told(context))
    return {
      children: [
        { type: 'text', text: `A panel on ${location}, told ${told(context)}` },
        { type: 'button', title: 'Back to the lesson', emphasis: 'quiet',
          action: { type: 'navigate',
            to: { page: 'lesson', params: { lesson: 'panels' } } } },
      ],
    }
  })
}
// #endregion
