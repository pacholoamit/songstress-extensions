// Genie Music, as a Songstress source: its catalogue in Search and on pages,
// its charts and playlists to follow by their links, and a page of its own
// that opens them and hands those links out.

import { registerCatalog, songstress } from 'songstress/server'
import { browsePage, collectionPage } from './browse'
import { album, artist, playlist, resolve, search, SOURCE, track } from './catalogue'

registerCatalog(SOURCE, { search, track, album, artist, playlist, resolve })
songstress.ui.pages.register('browse', browsePage)
songstress.ui.pages.register('collection', collectionPage)
