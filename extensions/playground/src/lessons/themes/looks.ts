// The looks the Themes lesson heard, newest first, in this app's memory: its
// listener (client.ts) writes them, its page (example.tsx) reads them.

import type { Look } from 'songstress/client'
import { createHeard } from '../../kit/heard'

export const looks = createHeard<Look>('themes')
