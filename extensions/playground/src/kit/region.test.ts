import { expect, it } from 'vitest'
import { jsonPart, shownOf, tabId } from './region'

// A manifest piece too long for one tab shows in parts: each holds the paths
// it names, with the objects above them, and its tab has an id of its own.

const PIECE = JSON.stringify({ contributes: { commands: [{ id: 'try' }], menus: { 'song/context': [{ command: 'try' }], sidebar: [{ command: 'try' }] } } })

it('keeps only the paths a part names, with what is above them', () => {
  expect(jsonPart(JSON.parse(PIECE), ['contributes.menus.sidebar'])).toEqual({ contributes: { menus: { sidebar: [{ command: 'try' }] } } })
  expect(() => jsonPart(JSON.parse(PIECE), ['contributes.menus.genre/context'])).toThrow('The JSON holds no contributes.menus.genre/context')
})

it('shows a whole piece, or a part of it, printed with two spaces', () => {
  expect(shownOf({ tab: 'songstress.json', file: 'piece.json' }, PIECE)).toBe(JSON.stringify(JSON.parse(PIECE), null, 2))
  const part = { tab: 'More places', file: 'piece.json', paths: ['contributes.commands'] }
  expect(shownOf(part, PIECE)).toBe(JSON.stringify({ contributes: { commands: [{ id: 'try' }] } }, null, 2))
  expect([tabId(part), tabId({ tab: 'Server', file: 'server.ts' })]).toEqual(['piece.json#More places', 'server.ts'])
})

it('shows a code file’s region', () => {
  expect(shownOf({ tab: 'Server', file: 'server.ts' }, 'a\n// #region example\n  b\n// #endregion\nc')).toBe('b')
})
