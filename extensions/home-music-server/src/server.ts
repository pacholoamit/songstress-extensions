// A person's own Jellyfin, as a Songstress source: its music in Search and on
// pages, its audio to play and to keep, its lyrics, and a Home shelf of what
// is new there. Written from Jellyfin's API description (api.jellyfin.org).

import { registerCatalog, songstress } from 'songstress/server'
import { available, locate, stream } from './audio'
import { testConnection } from './connection'
import { album, artist, playlist, search, track } from './library'
import { lyrics } from './lyrics'
import { albumPage, newOnJellyfin } from './shelf'

const SOURCE = 'jellyfin'

registerCatalog(SOURCE, { search, track, album, artist, playlist })
songstress.providers.play.register(SOURCE, { resolve: (song) => stream(song.id) })
songstress.providers.download.register(SOURCE, { check: available, locate })
songstress.providers.lyrics.register(SOURCE, { find: lyrics })
songstress.commands.register('test-connection', testConnection)
songstress.ui.panels.register('new', newOnJellyfin)
songstress.ui.pages.register('album', albumPage)
