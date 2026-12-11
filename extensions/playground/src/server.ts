// The server entry. It runs on the Songstress server, in its sandbox, for
// every member: what each lesson does on the server, gathered by
// src/lessons/server.ts, which `pnpm manifest:playground` writes, and the
// guide, the course drawn by the server where client code does not run, and
// the command the app's lesson pages ask for a lesson's code with: the text is
// this entry's alone. A register whose permission is not granted registers
// nothing, and the rest of the entry runs.

import './kit/codeRead'
import './lessons/server'
import './kit/guide/commands'
import './kit/guide/pages'
