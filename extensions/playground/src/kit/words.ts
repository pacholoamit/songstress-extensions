// The words every page of Playground shares, in one place so they read the
// same everywhere and test/words.test.ts holds them to the course's rules
// (plain, sentence case, no dashes, no exclamation marks).

/** The address of Songstress's docs, which every Read more link is under. */
export const DOCS = 'https://songstress.app'

/** Playground's own page of the docs. */
export const PLAYGROUND_DOCS = `${DOCS}/docs/develop/playground`

/** "1 short lesson", "90 short lessons". */
export const lessonsCount = (count: number) => (count === 1 ? '1 short lesson' : `${count} short lessons`)

/** The command that runs a lesson's own test, from the official repository's root: the lesson's folder, and its test's
 * name. */
export const testCommand = (path: string) => `pnpm vitest run extensions/playground/src/lessons/${path}`

/** The words of the pages. */
export const WORDS = {
  done: 'Done',
  lessonDone: 'Lesson done',
  tryIt: 'Try it',
  doThis: 'Do this',
  theCode: 'The code',
  showTheCode: 'Show the code',
  codeFailedTitle: 'The code did not load',
  codeFailedText: 'Songstress’s server did not answer. Try again, or read the file in the repository, at the path below.',
  tryAgain: 'Try again',
  notYet: 'This part runs once the permission above is allowed.',
  noCodeTitle: 'No code to show',
  noCodeText: 'Songstress’s server has no copy of this file. Read it in the repository, at the path below.',
  readMore: 'Read more',
  previous: 'Previous',
  finish: 'Finish',
  copyTheCode: 'Copy the code',
  doItAgain: 'Do it again',
  noLesson: 'There is no lesson by that name',
  noLessonText: 'It may have moved. The contents list every lesson.',
  openContents: 'Open the contents',
  heroTitle: 'Learn to build Songstress extensions',
  heroText: (count: number) => `${lessonsCount(count)}. Each explains one part, shows the code that runs it, and checks itself when you do it.`,
  guideHeroText: (count: number) => `${lessonsCount(count)}, each with its code. Those that run here check themselves when you do them.`,
  startFirst: 'Start the first lesson',
  next: 'Next',
  continue: 'Continue',
  finishedTitle: 'You finished Playground',
  finishedText: 'You have used every part of the SDK at least once. Start your own:',
  createCommand: 'npm create songstress-extension@latest',
  copyCommand: 'Copy the command',
  copyTest: 'Copy the test’s command',
  openDocs: 'Open the docs',
  findLabel: 'Find a lesson',
  findPlaceholder: 'A lesson or an API call',
  nothingFound: 'No lesson covers that yet',
  reset: 'Reset my progress',
  resetTitle: 'Start Playground again?',
  resetMessage: 'Your progress and everything you made in the lessons go.',
  resetConfirm: 'Start again',
  inTheDocs: 'Playground in the docs',
  spriteDescription: 'A small dog waves once, then waits',
} as const

/** "Controls and forms · 1 of 8". */
export const positionLine = (track: string, index: number, count: number) => `${track} · ${index} of ${count}`

/** "3 of 9 done". */
export const doneLine = (done: number, count: number) => `${done} of ${count} done`

/** "Next: Toggles", "Next track: Collections". */
export const nextLine = (title: string, sameTrack: boolean) => (sameTrack ? `Next: ${title}` : `Next track: ${title}`)

/** "Since API 0.1.13". */
export const sinceLine = (version: string) => `Since API ${version}`

/** Where a lesson cannot run: the callout's words, from where it does. */
export function elsewhereWords(runs: { web: boolean; desktop: boolean; phone: boolean }): { title: string; text: string; row: string } {
  if (runs.web && runs.desktop && !runs.phone) {
    return {
      title: 'Runs on the web and desktop apps',
      text: 'Open this lesson in the web app or the desktop app to try it. Your progress follows you.',
      row: 'In the web or desktop app',
    }
  }
  return {
    title: 'Runs where Songstress runs extension code',
    text: 'Open this lesson in the web app, the desktop app, or a phone build that is not from an app store to try it. Your progress follows you.',
    row: 'Where extension code runs',
  }
}

/** The callout of a lesson whose permission is missing. */
export const NEEDS = {
  memberTitle: 'This lesson needs your yes',
  memberText: (reason: string) => `${reason} Say yes in Settings ▸ Privacy.`,
  openPrivacy: 'Open Privacy',
  adminTitle: "Your server's admin hasn't allowed this",
  adminText: (reason: string) => `${reason} An admin allows it in Manage ▸ Extensions ▸ Playground.`,
} as const
