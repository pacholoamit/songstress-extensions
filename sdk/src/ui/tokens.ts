import type { Emphasis, Size, Space, Tone, Width } from '../api/index'

// The named steps a tree says size, room and colour with, as lists: the
// readers keep a value only when it is one of these, and the apps' tables
// name a measure of their own for each. Shared by every reader and the
// conformance suite.

/** Colour by what it means; the theme decides the colour itself. */
export const TONES: readonly Tone[] = ['default', 'muted', 'accent', 'success', 'warning', 'danger', 'info']

/** The steps of size. */
export const SIZES: readonly Size[] = ['small', 'medium', 'large']

/** The steps of room, between things (`gap`) or inside one (`padding`). */
export const SPACES: readonly Space[] = ['none', 'xsmall', 'small', 'medium', 'large', 'xlarge']

/** How much a button asks to be seen. */
export const EMPHASES: readonly Emphasis[] = ['primary', 'secondary', 'quiet', 'danger']

/** Across its parent, or as wide as what it holds. */
export const WIDTHS: readonly Width[] = ['fill', 'hug']

/** How a stack's or a box's children line up across it. */
export const ALIGNS: readonly ('start' | 'center' | 'end' | 'stretch')[] = ['start', 'center', 'end', 'stretch']

/** How a stack's children share the room along it. */
export const JUSTIFIES: readonly ('start' | 'center' | 'end' | 'between')[] = ['start', 'center', 'end', 'between']
