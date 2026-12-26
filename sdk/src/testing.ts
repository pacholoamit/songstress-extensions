// songstress/testing: a stand-in Songstress for an extension's own tests.
//
//   const host = createMockHost({ manifest, settings: { token: 'abc' } })
//   await import('./server')                    // the entry registers
//   await host.emit('onScrobble', song, play)   // a play counts
//   expect(host.requests).toHaveLength(1)
//   host.remove()
//
// It keeps what the entry registers and lets a test call it as Songstress
// does (a hook, a command, a page, panel or status item rendered and read as
// every app reads it, or mounted with its state as an app shows it, a job's
// run, a route's request), answers the store, the
// secrets and the settings from memory, and hands the network to a function
// of the test's. Given the manifest it also refuses what a real host refuses
// for the same reason: a call or a register whose permission the manifest
// does not ask for, a request to a host it does not name, a hook it does not
// list, and a page, job or route it does not declare; what the admin and each
// member granted are `granted` and `library.yes`, and `setGranted` changes
// them. It runs no sandbox: limits and deadlines are a real server's to show
// (`songstress dev`).

export { createMockHost } from './testing/host'
export { mount } from './testing/mounting'
export { openView } from './testing/views'
export type { OpenedView, OpenViewOptions, ViewElement } from './testing/views'
export type { MountOptions } from './testing/mounting'
export type { Mounted } from './testing/mounted'
export type {
  HookArguments,
  HookName,
  MockCall,
  MockHost,
  MockHostOptions,
  MockManifest,
  MockRequest,
  ProviderOf,
} from './testing/host'
export type { Drawn, MockJobRun, MockJobStart, MockProgress, MockRouteAnswer, Rendered, RenderContexts } from './testing/work'
export type { MockPost, MockStartedJob } from './testing/sent'
export type { MockLibrary, MockLibraryState, MockPlaylist } from './testing/library'
export type { MockPlayer, MockPlayerState } from './testing/player'
export type { MockUpload } from './testing/files'
