// The settings the Settings lesson heard changed, newest first, in this app's
// memory: its listener (client.ts) writes them, its page (example.tsx) reads
// them.

import { createHeard } from '../../kit/heard'

export const changes = createHeard<string>('settings')
