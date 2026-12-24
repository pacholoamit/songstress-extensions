// A view's file at the element cap and one over it, as a browser parses them
// (the review of Phase C, M11): the app (viewMarkup.ts) and `songstress check`
// both count by viewWeight, so both take the one and refuse the other. A
// count of `<` and a letter is neither: the tables' tbody is implied, and the
// sheet, the comment and the attribute each hold a `<` and a letter that is
// no element.

import { VIEW_CAPS } from '../ui/viewContract'

/** A table as written: four elements as parsed, its tbody implied. */
const TABLE = '<table><tr><td>1</td></tr></table>'
const TABLES = 500

/** A file of `elements` elements: a sheet (in the head), a div, the tables, and `i`s for the rest. */
const file = (elements: number) =>
  `<style>i<b{color:red}</style><!-- <i></i> --><div title="<i>">${TABLE.repeat(TABLES)}${'<i></i>'.repeat(elements - 2 - 4 * TABLES)}</div>`

export const AT_ELEMENT_CAP = file(VIEW_CAPS.elements)
export const OVER_ELEMENT_CAP = file(VIEW_CAPS.elements + 1)
/** The markup `songstress build` makes a file at the cap of: its runner is an element too. */
export const BUILT_AT_ELEMENT_CAP = file(VIEW_CAPS.elements - 1)
