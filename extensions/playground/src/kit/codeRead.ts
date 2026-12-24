// The command the app's lesson page asks for one file's code with, once the
// person opens it (kit/CodeOnAsk.tsx): the server entry holds the text, the
// client entry none of it.

import { songstress } from 'songstress/server'
import { CODE_COMMAND } from './Code'
import { shownText } from './shownCode'

/** The text one code tab shows: `{ lesson, part }`, the part by its tab's id (kit/region.ts `tabId`). */
songstress.commands.register<{ lesson?: unknown; part?: unknown } | undefined>(CODE_COMMAND, (input) => ({ value: shownText(input?.lesson, input?.part) }))
