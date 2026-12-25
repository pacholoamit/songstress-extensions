/**
 * What a server holds an extension's code and package to, where `songstress
 * check` says it before an install does and the mock host plays it. SPEC.md
 * section 9 ("Limits") says what each one keeps. The server's own numbers are
 * held to the same table (testdata/data/limits.json, which its Go test reads);
 * the caps on a tree are UI_CAPS, a surface's SURFACE_CAPS, a view's VIEW_CAPS
 * and a store's testdata/data/storage-caps.json.
 */
export const LIMITS = {
  /** What a server entry has registered at once, handlers and listeners together: more than a manifest can declare. */
  registrations: 1024,
  /** One of the package's own images (`contributes.assets`), and the pixels of all of them together. */
  assetBytes: 4 << 20,
  assetPixels: 4 * 4096 * 4096,
  /** Two redraws of one server-drawn target for one member (`ui.refresh`), at least. */
  refreshGapMs: 1000,
  /** A message to a member's open apps (`ui.post`), as JSON, and how many a minute. */
  postBytes: 64 << 10,
  postsPerMinute: 300,
  /** A route's request and its answer, as JSON. */
  routeInBytes: 1 << 20,
  routeOutBytes: 1000 << 10,
  /** What an action or a form carries back to its command, as JSON. */
  inputBytes: 64 << 10,
  /** A job's input as JSON, how long a run may wait first, and how many may wait. */
  jobInputBytes: 8 << 10,
  jobWaitSeconds: 366 * 86_400,
  jobRunsWaiting: 500,
  /** Reads of one member's own a minute, and pages of the catalogue, lyrics and files. */
  readsPerMinute: 300,
  catalogueReadsPerMinute: 300,
  /** One part of an extension's files: its bytes, its files, its images' pixels, and code's writes a minute. */
  partBytes: 64 << 20,
  partFiles: 200,
  partPixels: 16 * 4096 * 4096,
  fileWritesPerMinute: 300,
  /** One file: written from code, read by code, sent by a person; and how many files one upload sends. */
  fileWriteBytes: 512 << 10,
  fileReadBytes: 1 << 20,
  uploadBytes: 8 << 20,
  uploadFiles: 4,
} as const

/**
 * What an app holds client code's lists to before they leave it (the apps' sandbox/lists.ts; the mock host's
 * testing/lists.ts): so many asked at once and then a second, so many out at once, and the seconds each has, its wait
 * for a turn counted. A minute of them stays within the server's own count, so code that reads page after page waits
 * its turn here and is not refused there.
 */
export const LIST_PACE = { atOnce: 20, perSecond: 4, out: 2, seconds: 20 } as const
