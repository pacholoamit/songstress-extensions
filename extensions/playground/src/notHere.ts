// What the SDK records that no lesson teaches, and why: each a name (as
// test/coverage.test.ts says them) or a pattern of names. The coverage test fails on a
// row that no longer names anything the SDK has.

export interface NotHere {
  readonly match: string | RegExp
  readonly why: string
}

export const NOT_HERE: readonly NotHere[] = [
  ...[
    'controlValue',
    'handledOf',
    'listOf',
    'numberOf',
    'objectOf',
    'stringsOf',
    'textOf',
    'isWebAddress',
    'MOUNT_ID_LENGTH',
    'MOUNT_PUSH',
    'readUpdate',
    'readSurfaceState',
    'mergeSurfaceState',
    'readViewImage',
    'readViewPatch',
    'viewOpChars',
    'viewStyleUnescaped',
    'VIEW_IMAGE',
  ].map((match) => ({
    match,
    why: "The reader's and the mount protocol's parts: the apps and the server call them to read a tree; an extension never does.",
  })),
  {
    match: 'settingReads',
    why: 'What a value kept from before an update reads as: the apps and the mock host call it; an extension reads a setting with settings.get.',
  },
  {
    match: /^Drawn/,
    why: 'What an app draws, read by the apps: the reader answers it, an extension never writes it.',
  },
  ...['MountSession', 'SignedImage', 'ViewStart', 'ViewFrameMessage', 'ViewWorkerMessage'].map((match) => ({
    match,
    why: "What passes between an app and an extension's sandbox or a view's worker: Songstress speaks it, an extension never does.",
  })),
]
