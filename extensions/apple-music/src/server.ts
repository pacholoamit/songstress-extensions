// Apple Music, as a Songstress source: its catalogue in Search and on pages,
// the facts of a song (its ISRC above all), songs like it, lyrics, synced,
// with your own Media User Token, and a page of its own with its charts. It
// joins the iTunes group: Apple Music's ids are the iTunes catalogue's.

import { registerCatalog, songstress } from 'songstress/server'
import { browsePage, collectionPage } from './browse'
import { fetchAlbum, fetchArtist, fetchPlaylist, fetchTrack, resolve, search } from './catalogue'
import { lyrics } from './lyrics'
import { enrich, similarTracks } from './song'

const SOURCE = 'apple-music'

registerCatalog(SOURCE, { search, track: (id) => fetchTrack(id), album: (id) => fetchAlbum(id), playlist: (id) => fetchPlaylist(id), artist: (id) => fetchArtist(id), resolve })
songstress.providers.metadata.register(SOURCE, { enrich })
songstress.providers.recommend.register(SOURCE, { similarTracks })
songstress.providers.lyrics.register(SOURCE, { find: lyrics })
songstress.ui.pages.register('browse', browsePage)
songstress.ui.pages.register('collection', collectionPage)
