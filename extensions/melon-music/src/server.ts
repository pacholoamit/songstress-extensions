// Melon Music, as a Songstress source: its catalogue in Search and from its
// links, and the words of its songs.

import { registerCatalog, songstress } from 'songstress/server'
import { album, artist, resolve, search, track } from './catalogue'
import { find } from './lyrics'

registerCatalog('melon-music', { search, track, album, artist, resolve })
songstress.providers.lyrics.register('melon-music', { find })
