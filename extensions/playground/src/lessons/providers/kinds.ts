// The eleven kinds as the Providers lesson shows them: what code answers, when
// Songstress asks, the lesson that runs it, and Playground's own declaration
// of it, as Playground's manifest holds it.

import type { ProviderKind } from 'songstress/manifest'
import manifest from '../../../songstress.json'
import type { LessonMeta } from '../../kit/types'
import { lesson as lyrics } from '../provider-lyrics/lesson'
import { lesson as metadata } from '../provider-metadata/lesson'
import { lesson as play } from '../provider-play/lesson'
import { lesson as scrobble } from '../provider-scrobble/lesson'
import { lesson as search } from '../provider-search/lesson'

/** A kind, as the lesson tells it. */
export interface Kind {
  /** What its code answers. */
  readonly answers: string
  /** When Songstress asks it. */
  readonly asked: string
  /** The lesson that runs it in place. */
  readonly lesson: LessonMeta
}

export const KINDS: Readonly<Record<ProviderKind, Kind>> = {
  search: { answers: '`search(query)`: results of each type asked for', asked: 'For a member, as they search', lesson: search },
  lookup: { answers: '`track`, `album`, `artist` and `playlist` by the source’s own id', asked: 'For a member, as they open a result', lesson: search },
  links: { answers: '`resolve(url)`: what a link its `patterns` claim is', asked: 'For a member, as they paste a link', lesson: search },
  lyrics: { answers: '`find(song)`: synced or plain lines, instrumental, or none', asked: 'By the server for itself, in its nightly pass', lesson: lyrics },
  metadata: { answers: '`releases`, `topTracks`, `releaseTracks`, and `enrich(track)`', asked: 'By the server, for an artist’s releases and a track’s missing facts', lesson: metadata },
  artwork: { answers: '`artistPhoto(artist)` and `albumCover(album)`', asked: 'By the server for itself, and kept', lesson: metadata },
  artistInfo: { answers: '`biography(artist)` and `similarArtists(artist, limit)`', asked: 'By the server for itself, and kept', lesson: metadata },
  scrobble: { answers: '`scrobble(play)`, and `nowPlaying(play)`', asked: 'For each member who said yes to `listening.read`, as they play', lesson: scrobble },
  recommend: { answers: '`similarTracks`, `artistRadio` and `contextMix`', asked: 'For radio and mixes', lesson: scrobble },
  play: { answers: '`resolve(track)`: where one whole audio file is', asked: 'Once the admin turns it on, for radio and mixes', lesson: play },
  download: { answers: '`check(track)`, then `locate({ id, quality })`', asked: 'Once the admin adds it to the acquisition order', lesson: play },
}

const PROVIDERS: Partial<Record<ProviderKind, unknown>> = manifest.contributes.providers

/** Playground's own declaration of a kind, as its manifest holds it. */
export const declared = (kind: ProviderKind) => JSON.stringify({ [kind]: PROVIDERS[kind] }, null, 2)
