// The lessons of the curriculum not written yet, each with what it will
// teach, by the coverage test's names (test/coverage.test.ts says them). The builder
// who writes a lesson moves its entry here into the lesson's `covers` and
// deletes it; test/coverage.test.ts fails while a written lesson stays here,
// or an unwritten one is missing. Playground is released when this is empty.
// A lesson whose subject the SDK does not record by name (the starter, the
// logs, the agent's skill) waits here with nothing.

export const PENDING: Readonly<Record<string, readonly string[]>> = {
  offline: ['useConfirmed', 'testing:MockHost.offline'],
  crashes: [],
  // The rest of what API 0.1.18 brought to a test, waiting here until the
  // lessons on testing, in-app views, asking and sources teach it.
  required: [
    'testing:MockHost.disable',
    'testing:MockHost.dismiss',
    'testing:MockHost.setPlay',
    'testing:Mounted.drawn',
    'testing:Mounted.subscribe',
    'testing:Mounted.until',
    'testing:OpenedView.subscribe',
    'testing:OpenedView.until',
  ],
}
