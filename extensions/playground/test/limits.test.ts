// The numbers the lessons say, held to where each comes from: what the SDK
// exports (UI_CAPS, SURFACE_CAPS and the rest) where it exports the limit, and
// the words of its specification (SPEC.md, in its package) where the server or
// the app keeps it. An SDK that moves one fails here, by the lesson that still
// says the old one.

import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { LISTING_MIN_SCREENSHOTS, MAX_THEME_FILE_BYTES, MENU_LOCATIONS, PANEL_LOCATIONS } from 'songstress/manifest'
import { MAX_COLOR_LENGTH } from 'songstress/theme'
import { ICON_NAMES, MOUNT_INTERVAL, MOUNT_LIMIT, SIZES, SURFACE_CAPS, TONES, UI_CAPS } from 'songstress/ui'
import { describe, expect, it } from 'vitest'
import { courseLesson } from '../src/kit/course'
import { CALLS, PACKAGE, STORE } from '../src/lessons/sandbox/numbers'

const SPEC = readFileSync(join(dirname(createRequire(import.meta.url).resolve('songstress/package.json')), 'SPEC.md'), 'utf8')

const NAMES = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve']

/** A small number in words, as the lessons write one. */
const word = (count: number) => NAMES[count] ?? String(count)

/** What a lesson explains, as one text. */
const explained = (id: string) => courseLesson(id)?.explain.join(' ') ?? ''

/** A lesson, and what it says with the SDK's own number in it. */
const EXPORTED: readonly (readonly [string, string])[] = [
  ['choices', `two to ${word(UI_CAPS.segments)} choices side by side`],
  ['choices', `folds up to ${UI_CAPS.options} into a menu`],
  ['colours', `${MAX_COLOR_LENGTH} characters at most`],
  ['effects', `at most every ${MOUNT_INTERVAL} ms`],
  ['effects', `holds ${MOUNT_LIMIT} mounts of one extension`],
  ['glyphs', `one of the ${ICON_NAMES.length} in \`ICON_NAMES\``],
  ['glyphs', `one of ${word(SIZES.length)} \`SIZES\``],
  ['lists', `holds rows, ${UI_CAPS.items} at most`],
  ['menus', `the ${word(MENU_LOCATIONS.length)} of \`MENU_LOCATIONS\``],
  ['menus', `up to ${word(UI_CAPS.menu)} items in each`],
  ['notices', `up to ${word(UI_CAPS.buttons)} buttons`],
  ['panels', `one of the ${word(PANEL_LOCATIONS.length)} \`PANEL_LOCATIONS\``],
  ['publish', `${word(LISTING_MIN_SCREENSHOTS)} to ten \`screenshots\``],
  ['shelves', `${UI_CAPS.shelf} cards at most`],
  ['sidebar', `a count from 1 to ${SURFACE_CAPS.badge}`],
  ['tables', `one to ${word(UI_CAPS.columns)} columns, ${UI_CAPS.items} rows at most`],
  ['tabs', `two to ${word(UI_CAPS.tabs)} of them`],
  ['text', `one of the ${word(TONES.length)} \`TONES\``],
  ['text', `at 1 to ${UI_CAPS.lines} lines`],
  ['text-input', `up to ${UI_CAPS.text.toLocaleString('en')}`],
  ['themes', `${MAX_THEME_FILE_BYTES / 1024} KiB at most`],
]

/** What has fifteen seconds on the server. */
const PERSON_WAITS = "what a person waits for 15 (a command run, by a person or by client code's `execute`, a page, a panel, a status item or an overlay rendered, a route's request, each half of a sign-in)"

/** A lesson, what it says, and the specification's sentence it says it from. */
const SPECIFIED: readonly (readonly [string, string, string])[] = [
  ['canvas', 'at most 60 a second', 'for each frame the app shows, at most 60 a second'],
  ['crashes', 'The third in five minutes stops your extension for everyone', 'The third crash in five minutes stops the extension on that server, for everyone'],
  ['crashes', 'stopped three times in ten minutes', 'stopped three times in ten minutes, it is held back'],
  ['entries', 'Two calls at once may run in two copies of it, each with its own variables', 'The server runs an entry in two instances at most, the second made when a call finds the first busy'],
  ['files', 'A part holds 64 MiB and 200 files', 'Each part holds 64 MiB, 200 files'],
  ['jobs', 'One run has 28 seconds', "a job's run 28"],
  ['library-write', '200 songs a call, 60 changes a minute', 'at most 200 songs or marks a call and 60 changes a minute'],
  ['lifecycle', 'with ten seconds at most', '`onDisable` and `onUninstall` ten'],
  ['live', 'for one member at most once a second', "The server entry's asks for one member and one target are told at most once a second"],
  ['notices', 'ten an hour at most', 'At most ten an hour for one member'],
  ['overlays', 'up to four an extension', 'four overlays'],
  ['pages', 'within five seconds of a press', 'in this app in the last five seconds'],
  ['panels', 'Up to ten', 'ten panels'],
  ['provider-lyrics', '2,000 lines of 500 characters at most', "At most 2000 lines are kept. Each line's `text` is one line of at most 500 characters"],
  ['routes', 'A handler has 15 seconds', PERSON_WAITS],
  ['routes', 'a body is 1 MiB at most', "a route's 1 MiB"],
  ['sidebar', 'up to five entries', 'five sidebar entries'],
  ['storage', 'A value holds 256 KiB at most', 'a value takes 256 KiB at most as JSON'],
  ['sign-in', 'Each half has 15 seconds', PERSON_WAITS],
  ['status', 'Up to two', 'two status items'],
]

/** Every number the Sandbox lesson prints of the host's, and the specification's sentence it comes from. */
const PRINTED: Record<keyof typeof CALLS | keyof typeof STORE | keyof typeof PACKAGE, string> = {
  'Memory of a call': '64 MiB of memory, and for one call the time of what it answers',
  'A hook': 'a hook 30 seconds',
  'onDisable and onUninstall': '`onDisable` and `onUninstall` ten',
  'A command': PERSON_WAITS,
  'A page, panel, status item or overlay drawn': PERSON_WAITS,
  'A route': PERSON_WAITS,
  'Each half of a sign-in': PERSON_WAITS,
  'A provider: lyrics, scrobble': '10 for `lyrics` and `scrobble`',
  'A provider: search, links, lookup, artwork': '15 for `search`, `links`, `lookup` and `artwork`',
  'A provider: the rest': '25 for the rest',
  'A job’s run': "a job's run 28",
  'Runs of its jobs waiting': 'up to 500 waiting runs of one extension',
  'Loading the code': "the entry's top level, as it loads, 10",
  'Crashes in five minutes': 'The third crash in five minutes stops the extension',
  'Handlers and listeners on the server': '1,024 handlers and listeners registered at most',
  'A hook’s listeners in client code': 'takes 64 listeners',
  'Calls of client code at once': "The app carries out 32 of the code's calls at once",
  'Calls of the app waiting for client code': '1,024 calls may wait for their answers at once',
  'What client code sends the app': '500 messages or 8 MiB of text in a second',
  'Keys and secrets': "An extension's parts hold 10,000 keys and 8 MiB together, keys, values and secrets counted",
  'One value': 'a value takes 256 KiB at most as JSON',
  'What client code keeps for a member': '1,000 keys and 1 MiB in that part',
  'Files in one part': 'Each part holds 64 MiB, 200 files',
  'Files of every part': "an extension's parts together hold 512 MiB at most",
  'A file written by code': 'at most 512 KiB from code',
  'A file read by code': "a file's bytes, at most 1 MiB",
  'The archive': 'It is at most 32 MiB',
  'Files in it': 'holds at most 512 entries',
  'Unpacked': 'unpacks to at most 64 MiB, no file over 16 MiB',
  'Assets': "a package's assets hold 67,108,864 pixels (four of 4,096 by 4,096) in all at most",
  'An asset': 'An asset is at most 4 MiB',
  'A view': 'ONE file of at most 8 MiB',
  'A request by net.fetch': '30 seconds unless `timeoutMs` or the call\'s own deadline is sooner, ten redirects',
  'An answer’s body': "an answer's body of at most 2.5 MiB",
}

describe('the numbers the lessons say', () => {
  it.each(EXPORTED)('%s: "%s", as the SDK has it', (id, says) => {
    expect(explained(id)).toContain(says)
  })

  it.each(SPECIFIED)('%s: "%s", as the specification has it', (id, says, specified) => {
    expect(explained(id)).toContain(says)
    expect(SPEC).toContain(specified)
  })

  it.each(Object.entries(PRINTED))('the Sandbox lesson’s "%s", as the specification has it', (_name, specified) => {
    expect(SPEC).toContain(specified)
  })
})
