// The limits an extension meets, by group. Two groups are the SDK's own
// constants, printed as they are; the others are the host's numbers, each in
// the words of the SDK's SPEC.md (Limits, in the docs' API page).

/** One call of server code: its memory, and the time of what it answers. */
export const CALLS = {
  'Memory of a call': '64 MiB',
  'A hook': '30 seconds',
  'onDisable and onUninstall': '10 seconds',
  'A command': '15 seconds',
  'A page, panel, status item or overlay drawn': '15 seconds',
  'A route': '15 seconds',
  'Each half of a sign-in': '15 seconds',
  'A provider: lyrics, scrobble': '10 seconds',
  'A provider: search, links, lookup, artwork': '15 seconds',
  'A provider: the rest': '25 seconds',
  'A job’s run': '28 seconds',
  'Runs of its jobs waiting': '500',
  'Loading the code': '10 seconds',
  'Crashes in five minutes': 'Two: the third stops it',
  'Handlers and listeners on the server': '1,024',
  'A hook’s listeners in client code': '64',
  'Calls of client code at once': '32',
  'Calls of the app waiting for client code': '1,024',
  'What client code sends the app': '500 messages and 8 MiB a second',
}

/** What an extension keeps: its store, and its files. */
export const STORE = {
  'Keys and secrets': '10,000, of 8 MiB in all',
  'One value': '256 KiB',
  'What client code keeps for a member': '1,000 keys, of 1 MiB in all',
  'Files in one part': '200, of 64 MiB in all',
  'Files of every part': '512 MiB',
  'A file written by code': '512 KiB',
  'A file read by code': '1 MiB',
}

/** A package, and what it may fetch. */
export const PACKAGE = {
  'The archive': '32 MiB',
  'Files in it': '512',
  'Unpacked': '64 MiB, no file over 16 MiB',
  'Assets': '200, of 67,108,864 pixels in all',
  'An asset': '4 MiB',
  'A view': '8 MiB',
  'A request by net.fetch': '30 seconds and ten redirects',
  'An answer’s body': '2.5 MiB',
}
