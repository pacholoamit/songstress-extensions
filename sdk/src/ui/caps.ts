// The version of the declared interface's vocabulary and what an app draws of
// one tree, at most. The server holds an extension's answer to the same caps
// before an app sees it (testdata/ui-caps.json, which its Go test reads), and
// every app reads a tree with them again (songstress/ui's readers).

/** The version of the component vocabulary (the types of `ui`) this package
 * describes and its readers read. An app says which version it draws in
 * `ClientInfo.ui`. Version 2 added the tree screen, status items, and the
 * pick, input and notify actions; version 3 the layout blocks, the controls,
 * lists, tables and trees as blocks, sprites, covers and the canvas. */
export const UI_VERSION = 3

/**
 * What an app draws of one tree, at most (SPEC.md section 10: "the apps cap a
 * tree's size, depth and number of rows ... and do not draw a tree over a
 * cap"). A tree over a count is refused whole; a text over its length is cut.
 *
 * @example
 * ```ts
 * import { UI_CAPS } from 'songstress/ui'
 *
 * declare const songs: { id: string; title: string }[]
 *
 * // One answer of a list holds at most UI_CAPS.items rows: the rest come by `nextCursor`.
 * const rows = songs.slice(0, UI_CAPS.items).map((song) => ({ type: 'row' as const, id: song.id, title: song.title }))
 * ```
 */
export const UI_CAPS = {
  /** Nodes in one tree, rows and cards included. */
  nodes: 1500,
  /** Lists of blocks inside blocks. An app that draws vocabulary 2 holds a
   * tree to 8. */
  depth: 16,
  /** Rows or cards in one answer (more come by `nextCursor`). */
  items: 200,
  /** Sections of one list, grid or form. */
  sections: 30,
  /** Entries of one menu. */
  menu: 10,
  /** Fields of one form. */
  fields: 50,
  /** Choices of one picker, one select, and one pick. */
  options: 100,
  /** Buttons of one notice. */
  buttons: 2,
  /** What a status item says in the player, in characters. */
  status: 24,
  /** Cards on one shelf. */
  shelf: 30,
  /** A title, a label, a badge, in characters. */
  title: 120,
  /** A paragraph, in characters. */
  text: 2000,
  /** Functions of client code in one mounted tree. */
  handlers: 300,
  /** One tree as JSON text, in UTF-16 units: a quarter of the sandbox's
   * largest message. */
  bytes: 262144,
  /** Tabs of one `tabs` block. */
  tabs: 6,
  /** Columns of one table. */
  columns: 8,
  /** Choices of one segmented control. */
  segments: 5,
  /** Paragraphs of one `prose` block. */
  prose: 16,
  /** The most lines a `text` is cut to. */
  lines: 6,
  /** A block's `key`, in characters. */
  key: 64,
  /** Canvases in one tree. */
  canvases: 2,
  /** A canvas's side, in points (the smallest is 32). */
  canvasSide: 720,
  /** Frames of one sprite's row. */
  spriteFrames: 64,
  /** A sprite's frame side, in the image's own pixels. */
  spriteSide: 256,
  /** A sprite's frames a second. */
  spriteRate: 30,
  /** A sprite frame's own duration, in milliseconds, at least and at most. */
  spriteFrameMinMs: 16,
  spriteFrameMaxMs: 10000,
  /** Nodes in one overlay's tree: a box that may move over every page, drawn anew up to thirty times a second (60
   * before API 0.1.18). */
  overlayNodes: 200,
} as const
