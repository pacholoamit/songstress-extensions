import { contrast, mix } from './color'
import { WORDS } from './rules'
import { nearestTone } from './seed'
import type { ThemeToken, ThemeVariant } from './tokens'

/*
 * A look's voices where an app writes words in them. The rules hold a look's
 * third voice to 3:1 on its stage and a light look's status colours to less
 * (rules.ts: they were for placeholders, chevrons and marks), and that is what
 * a theme is refused or shown by. An app that writes words in those voices (a
 * caption, a time, "Allowed", a format's badge) moves each by tone alone, its
 * hue and chroma kept, until words in it read at 4.5:1 (WCAG 2; rules.ts
 * `WORDS`, held for every word, large type too), and never draws one
 * unreadable. A look that already holds is not touched, and neither
 * are its text and its grounds.
 *
 * Two places, two measures:
 * - `voicesOnStage`: on the look's own grounds, every screen but the player;
 * - `voicesOverArtwork`: on the full player, whose floor a cover tints
 *   (rules.ts PLAYER_FLOOR), so each voice stands further from the stage
 *   than 4.5:1 and a client's backdrop keeps what is left for the cover.
 *
 * Songstress's own look is not passed through either: it is drawn as designed.
 * The phones use both (apps/native src/theme).
 */

/** The grounds words sit on outside the player: the stage, a grouped surface,
 * and what is raised on it (a sheet, a menu). */
const GROUNDS: readonly ThemeToken[] = ['background', 'surface', 'surface.raised']

/** The voices words are written in besides the text. The accent is not one of
 * them here: it is the theme's own colour, and a label in it on a grouped
 * surface turns to the text where it does not read there. */
const VOICES: readonly ThemeToken[] = ['text.muted', 'text.faint', 'success', 'warning', 'danger', 'info']

/** The look with those voices moved to where words in them read on its
 * grounds. Never asked past the text's own ratio there: a look whose text is
 * nearer a ground than 4.5:1 keeps its voices at the text's. */
export function voicesOnStage(variant: ThemeVariant): ThemeVariant {
  const grounds = GROUNDS.map((token) => variant.colors[token])
  const least = (ink: string) => Math.min(...grounds.map((ground) => contrast(ink, ground)))
  const target = Math.min(WORDS, least(variant.colors.text))
  const colors = { ...variant.colors }
  for (const token of VOICES) colors[token] = nearestTone(colors[token], (candidate) => least(candidate) >= target)
  return { ...variant, colors }
}

/*
 * Words in the player also sit on washes of the look's ink, which bring the
 * ground toward them, so every ratio is held on the ground under the wash:
 * - the text's own on the heaviest (a tonal step under a button's label, 14%;
 *   a pill is 12%);
 * - the other voices' on a capsule's (a count's pill, a caption's capsule: 8%);
 * - the accent's also on its own wash (under a line in the accent, 13%).
 */
export const WASH = { text: 0x24 / 255, voice: 0x14 / 255, accent: 0x22 / 255 } as const

/** A ground under a wash of `ink`. */
export const washed = (ground: string, ink: string, amount: number): string => mix(ground, ink, amount)

/** The second voice (an artist under a title) and every other one (the times,
 * a caption, words in the accent or a status colour), on the look's stage
 * under a capsule's wash: 4.5:1 and 40% or 25% more. Never asked past the
 * text's own ratio there: a voice does not outrank the text, and a look whose
 * text is nearer the stage than this keeps its voices at the text's. */
const SECOND = 6.3
const OTHER = 5.6

const LIFTED: readonly (readonly [ThemeToken, number])[] = [
  ['text.muted', SECOND],
  ['text.faint', OTHER],
  ['accent', OTHER],
  ['success', OTHER],
  ['warning', OTHER],
  ['danger', OTHER],
  ['info', OTHER],
]

/** The look with those voices moved to where they hold over artwork; every
 * other colour, the text and the stage among them, as the look has it. */
export function voicesOverArtwork(variant: ThemeVariant): ThemeVariant {
  const stage = washed(variant.colors.background, variant.colors.text, WASH.voice)
  const most = contrast(variant.colors.text, stage)
  const colors = { ...variant.colors }
  for (const [token, wanted] of LIFTED) {
    const target = Math.min(wanted, most)
    colors[token] = nearestTone(colors[token], (candidate) => contrast(candidate, stage) >= target)
  }
  return { ...variant, colors }
}
