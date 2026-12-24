// Spotify Web, as a Songstress source: Spotify's own web player's catalogue
// in Search and on pages, the facts of a track Spotify keeps, the songs of a
// song's or an artist's radio, and a page of its own with what Spotify shows
// today. It joins the Spotify group, and serves a listener who has not
// connected Spotify.

import { registerCatalog, songstress } from 'songstress/server'
import { browsePage, collectionPage } from './browse'
import { fetchAlbum, fetchArtist, fetchPlaylist, fetchTrack, resolve, search } from './catalogue'
import { artistRadio, enrich, similarTracks } from './song'

const SOURCE = 'spotify-web'

registerCatalog(SOURCE, { search, track: fetchTrack, album: fetchAlbum, playlist: fetchPlaylist, artist: fetchArtist, resolve })
songstress.providers.metadata.register(SOURCE, { enrich })
songstress.providers.recommend.register(SOURCE, { similarTracks, artistRadio })
songstress.ui.pages.register('browse', browsePage)
songstress.ui.pages.register('collection', collectionPage)
