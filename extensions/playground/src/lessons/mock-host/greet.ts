// What the command answers, shared by the command, its test and the lesson
// page: what the page says the test expects is what the test asserts.

/** The welcome line the test gives the mock host's settings. */
export const TEST_WELCOME = 'Good evening'

/** The greeting for a name, with the server's welcome line. */
export const greetingOf = (welcome: string, name: string) => `${welcome.trim() || 'Hello'}, ${name.trim() || 'there'}`

/** The command that runs the test, from the official repository's root. */
export const TEST_COMMAND = 'pnpm vitest run extensions/playground/src/lessons/mock-host/greet'
