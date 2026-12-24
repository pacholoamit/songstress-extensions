// The limits an extension meets, by group. Two groups are the SDK's own
// constants, printed as they are; the others are the host's numbers, as its
// code holds them today (Limits, in the docs' API page).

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
  'Loading the code': '10 seconds',
  'A hook’s listeners in client code': '64',
  'Calls of client code waiting for answers': '1,024',
  'What client code sends the app': '500 messages and 8 MiB a second',
}

/** A package, and what it may fetch. */
export const PACKAGE = {
  'The archive': '32 MiB',
  'Files in it': '512',
  'Unpacked': '64 MiB, no file over 16 MiB',
  'An asset': '1 MiB',
  'A request by net.fetch': '30 seconds and ten redirects',
  'An answer’s body': '2.5 MiB',
}
