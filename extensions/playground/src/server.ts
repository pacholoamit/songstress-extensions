// The server entry. It runs on the Songstress server, in its sandbox, for
// every member: what each lesson does on the server, gathered by
// src/lessons/server.ts, which `pnpm manifest:playground` writes, and the
// guide, the course drawn by the server where client code does not run. The
// kit's own command comes first, so it is there whatever a lesson's register
// meets.

import './kit/refused'
import './lessons/server'
import './kit/guide/commands'
import './kit/guide/pages'
