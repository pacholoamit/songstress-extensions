// What a lesson is. A lesson is a folder under src/lessons/<id>/: its words
// and its facts as data (lesson.ts, a LessonMeta), its live part (practice.tsx,
// a Practice), the code it shows (example.tsx and the files its `code` names),
// and its part of the manifest (piece.json). The generated src/lessons/index.ts
// joins them into a Lesson. lesson.ts imports types only, so the manifest's
// generator (scripts/manifest.ts) reads it with Node and no JSX.

import type { Action, ClientInfo, PermissionName } from 'songstress/client'
import type { UiElement } from 'songstress/ui'

/** The twelve tracks, by id (src/lessons/tracks.ts). */
export type TrackId =
  | 'start'
  | 'components'
  | 'controls'
  | 'collections'
  | 'state'
  | 'surfaces'
  | 'server'
  | 'data'
  | 'providers'
  | 'themes'
  | 'settings'
  | 'shipping'

/** Where a lesson's live part runs: the web app, the desktop app, a phone build
 * that runs client code, and the server guide a phone from a store opens. */
export interface Runs {
  readonly web: boolean
  readonly desktop: boolean
  readonly phone: boolean
  readonly store: boolean
}

/** One row of "Do this": an imperative of ten words at most. */
export interface DoRow {
  readonly text: string
  /** Not needed for Done. */
  readonly optional?: boolean
}

/** One tab of "The code": a file of the lesson's folder. A `.ts` or `.tsx`
 * file shows its `// #region example` part (the whole file without one); a
 * `.json` file is printed with two spaces. */
export interface CodePart {
  readonly tab: string
  readonly file: string
  /** A `.json` file too long for one tab shows in parts: the paths this tab
   * holds (`contributes.menus.song/context`), each with what is above it. */
  readonly paths?: readonly string[]
}

/** A page of the docs a lesson points to: its path on songstress.app. */
export interface DocsLink {
  readonly title: string
  readonly path: `/docs/${string}`
}

/**
 * A step of a lesson's walk, as a person would take it: the unit test walks
 * them on the mock host (kit/walk.ts), the Playwright spec in the web app and
 * the Maestro flows on the phones. Every control a step names has a label
 * unique on its page.
 */
export type Step =
  | { readonly press: string }
  | { readonly change: string; readonly to: string | number | boolean }
  | { readonly type: string; readonly text: string }
  | { readonly submit: string }
  | { readonly choose: string; readonly option: string }
  | { readonly confirm: true }
  | { readonly answer: string }
  | { readonly pick: string }
  | { readonly upload: string }
  | { readonly open: 'sidebar'; readonly title: string }
  | { readonly open: 'menu'; readonly kind: string; readonly command: string }
  | { readonly app: AppStep }
  | { readonly wait: string; readonly seconds: number }
  | { readonly expect: 'text'; readonly text: string }
  | { readonly expect: 'done' }
  | { readonly api: 'GET' | 'POST'; readonly path: string; readonly has: string }

/** What a person does in Songstress itself, outside Playground: a test on the
 * mock host plays it through the lesson test's own `app` answers. Those of
 * Playground's settings page (Settings ▸ Extensions ▸ Playground): change the
 * Greeting setting, press its "Say my greeting" button (an admin's stands in
 * Manage ▸ Extensions ▸ Playground), sign in to the practice service and out,
 * and set the Practice secret setting. And in Settings ▸ Appearance: pick
 * Playground's practice theme, then their own, or turn light or dark. With the
 * app's own player: play, pause, skip, heart the song playing, and let a song
 * play on until its next synced line is sung. And elsewhere in the app: open an
 * album, then come back to the lesson. */
export type AppStep =
  | 'play'
  | 'pause'
  | 'skip'
  | 'sing line'
  | 'open album'
  | 'appearance light'
  | 'appearance dark'
  | 'heart song'
  | 'change greeting'
  | 'say greeting'
  | 'sign in'
  | 'sign out'
  | 'set secret'
  | 'pick playground theme'
  | 'pick own theme'

/** A lesson's words and facts: lesson.ts, data only. */
export interface LessonMeta {
  readonly id: string
  readonly track: TrackId
  /** A noun of one to three words, sentence case: "Buttons", "Kept and live". */
  readonly title: string
  /** What of the SDK it teaches, by the coverage test's names (test/coverage.test.ts). */
  readonly covers: readonly string[]
  /** The permissions its live part needs; the page says so when one is missing. */
  readonly needs?: readonly PermissionName[]
  readonly runs: Runs
  /** An app's capability its live part needs besides (an overlay, a canvas, an in-app view). */
  readonly capability?: 'canvas' | 'overlays' | 'inAppViews'
  /** Where it runs, said where it cannot: the callout's title and text. Left
   * out, the kit says it from `runs`. */
  readonly elsewhere?: { readonly title: string; readonly text: string }
  /** The API version that brought what it teaches, when newer than 0.1.0. */
  readonly since?: string
  /** One to three paragraphs, 90 words at most, in the manifest's prose format. */
  readonly explain: readonly string[]
  /** One to three rows. */
  readonly do: readonly DoRow[]
  readonly code: readonly CodePart[]
  readonly docs: readonly DocsLink[]
  readonly test: readonly Step[]
}

/** What a lesson's live part is given. */
export interface PracticeProps {
  readonly lesson: LessonMeta
  /** The rows of "Do this" met so far. */
  readonly met: readonly number[]
  /** Marks a row met. Answers the "Lesson done" toast when it finishes the
   * lesson: return it from the handler that met it. */
  meet(row: number): Action | undefined
  /** Says under a row what is left ("Two of three seen"). */
  note(row: number, text: string): void
  /** The app the lesson is open in. */
  readonly client: ClientInfo
  /** The member. */
  readonly userId: string
}

/** A lesson's live part: practice.tsx's `Practice`. */
export type Practice = (props: PracticeProps) => UiElement

/** A lesson as both entries hold it (src/lessons/course.ts): its words and
 * facts, with no live part, so the server entry carries none of the lessons'
 * client code, and no text of its code, which the server entry alone holds
 * (src/lessons/sources.ts, kit/shownCode.ts). */
export type LessonData = LessonMeta

/** A lesson as the app's pages use it: its data and its live part. */
export interface Lesson extends LessonData {
  readonly Practice: Practice
}

/** What the guide's own command (guide-do) does for one press of a lesson's
 * guide part: the row it meets for the member who pressed, and the action the
 * app carries out next, if any, given what the person wrote when an `input`
 * asked. With none, the app draws the page again, as after any command (an older app, as guide-do tells it). */
export interface GuidePress {
  readonly row: number
  then?(answer: string | undefined): Action
}

/** A step of a guide part's walk: a step on the guide's lesson page, or a
 * visit to the page a press there opens (a `navigate`, answered by the press
 * or by guide-do): its steps are taken there, then the lesson is shown again.
 * Songstress's own page of what a source finds (`catalog`) takes none: the
 * walk asks the source for it, as the page does.
 * `more` asks the visited list for its next rows first, as the app does when
 * the person reaches its end. */
export type GuideStep = Step | { readonly visit: string; readonly more?: boolean; readonly steps: readonly Step[] }

/**
 * A lesson's live part in the server guide (guide.tsx's `guide`), drawn by the
 * server where client code does not run: every handler is an action, and the
 * rows it meets are read from what the lesson keeps, each time the page is
 * drawn. It runs the lesson's own commands and opens its own pages; it never
 * does in a second way what the lesson does.
 */
export interface GuidePart<Kept = unknown> {
  /** The rows of "Do this" the guide can meet; the others say where they run. */
  readonly rows: readonly number[]
  /** Reads what the lesson kept for the member: its own keys only. */
  read(userId: string): Promise<Kept>
  /** The rows met, by what is kept. */
  met(kept: Kept): readonly number[]
  /** The live part, drawn once a render. */
  Try(props: { readonly kept: Kept }): UiElement
  /** The presses guide-do answers, by name. */
  readonly presses?: Readonly<Record<string, GuidePress>>
  /** The walk the guide's test takes, ending with the lesson done (or, where
   * the guide cannot meet every row it needs, with the rows it can). */
  readonly walk: readonly GuideStep[]
}

/** A track: its title, its icon and its lessons in order, written or not yet. */
export interface Track {
  readonly id: TrackId
  readonly title: string
  readonly icon: 'play' | 'list' | 'settings' | 'folder' | 'refresh' | 'image' | 'server' | 'music' | 'globe' | 'sparkles' | 'key' | 'check'
  readonly lessons: readonly string[]
}
