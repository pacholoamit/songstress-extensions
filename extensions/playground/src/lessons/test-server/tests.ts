// The tests of the server's parts, by the part they test: their titles are
// the tests' own names (server.test.ts), and the command runs one of them.

export const TESTS = {
  job: 'runs the practice job in slices, for the member who started it',
  route: 'answers the route to the member the session names',
} as const

export type Part = keyof typeof TESTS

/** The command that runs one part's test, from the official repository's root. */
export const commandFor = (part: Part) => `pnpm vitest run extensions/playground/src/lessons/test-server -t "${TESTS[part]}"`
