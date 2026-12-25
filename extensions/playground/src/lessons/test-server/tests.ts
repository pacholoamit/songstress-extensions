// The tests of the server's parts, by the part they test: their titles are
// the tests' own names (server.test.ts), and the command runs one of them.

import { testCommand } from '../../kit/words'

export const TESTS = {
  job: 'runs the practice job in slices, for the member who started it',
  route: 'answers the route to the member the session names',
} as const

export type Part = keyof typeof TESTS

/** The command that runs one part's test. */
export const commandFor = (part: Part) => `${testCommand('test-server')} -t "${TESTS[part]}"`
