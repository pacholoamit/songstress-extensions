// What the server's own registers were refused, for a lesson's page to say so.
// The server entry loads it before any lesson, so it answers even when a
// lesson's register was refused. SEAM G1 (API 0.1.17): host.permissions()
// answers every grant; until then this answers the ones Playground met.

import { songstress } from 'songstress/server'
import { refusedHere } from './guards'

songstress.commands.register('grants-refused', () => ({ value: refusedHere() }))
