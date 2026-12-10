import { type RecommendedTrack, type RecommendProvider, type ScrobbleProvider, songstress } from 'songstress/server'
import { SOURCE, TRACKS } from '../providers/catalogue'
import { whereGranted } from '../../kit/guards'
import { practiceOnly } from '../providers/source'
import { HEARD, type Heard } from './heard'

const asRecommended = (one: (typeof TRACKS)[number], at: number): RecommendedTrack =>
  ({ title: one.title, artist: one.artists[0] ?? '', album: one.album, durationS: one.durationS, score: 1 - at / 10 })

// #region example
const { storage } = songstress

export const scrobble: ScrobbleProvider = {
  // A play the member finished, theirs alone: a real source would send
  // it on to their account there. This one keeps the last five.
  async scrobble({ song }, { userId }) {
    // The member Songstress hands over, never one a caller's play names.
    if (!userId) return
    const heard = (await storage.get<Heard[]>(HEARD, { userId })) ?? []
    const play = { title: song.title, artist: song.artist }
    await storage.set(HEARD, [play, ...heard].slice(0, 5), { userId })
  },
}

export const recommend: RecommendProvider = {
  // Songs by name, not by id: Songstress matches them to the library.
  // The highest score first, at most `limit`.
  similarTracks: ({ title, artist }, limit) => TRACKS
    .filter((one) => one.title !== title)
    .sort((a, b) => Number(b.artists.includes(artist ?? ''))
      - Number(a.artists.includes(artist ?? '')))
    .slice(0, limit).map(asRecommended),
  artistRadio: ({ artist }, limit) => TRACKS
    .filter((one) => one.artists.includes(artist ?? ''))
    .slice(0, limit).map(asRecommended),
}

// Told of a member's plays only while they have this lesson on. The
// radio never answers for real: no library holds its made-up songs.
const { providers } = songstress
whereGranted('providers', () => {
  providers.scrobble.register(SOURCE, practiceOnly('scrobble', scrobble))
  providers.recommend.register(SOURCE,
    practiceOnly('recommend', recommend))
})
// #endregion
