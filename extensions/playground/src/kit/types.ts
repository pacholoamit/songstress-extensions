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

/** Where a lesson's live part runs: the web app, the macOS app, a phone build
 * that runs client code, and the server guide a phone from a store opens. */
export interface Runs {
  readonly web: boolean
  readonly mac: boolean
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
 * Greeting setting, press its "Say my greeting" button, sign in to the
 * practice service and out, and set the Practice secret setting. And in
 * Settings ▸ Appearance: pick Playground's practice theme, then their own, or
 * turn light or dark. With the app's own player: play, pause, skip, heart the
 * song playing, let a song play on until its next synced line is sung, and open
 * the full player over the page and close it. */
export type AppStep =
  | 'play'
  | 'pause'
  | 'skip'
  | 'sing line'
  | 'open full player'
  | 'close full player'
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

/** A lesson as the pages use it: its meta, its live part, and the text of its code. */
export interface Lesson extends LessonMeta {
  readonly Practice: Practice
  /** The text of each file its `code` names, by file name; null until
   * `songstress build` reads a file's text (kit/sources.ts). */
  readonly sources: Readonly<Record<string, string | null>>
}

/** A track: its title, its icon and its lessons in order, written or not yet. */
export interface Track {
  readonly id: TrackId
  readonly title: string
  readonly icon: 'play' | 'list' | 'settings' | 'folder' | 'refresh' | 'image' | 'server' | 'music' | 'globe' | 'sparkles' | 'key' | 'check'
  readonly lessons: readonly string[]
}
