import type { Action, RenderContext, Screen } from 'songstress'
import { stationsScreen } from '../lists/screen'
import { mixesScreen } from '../shelves/screen'
import { foldersScreen } from '../trees/screen'

// #region example
// The practice page answers the kind of screen it was opened with. Each is a
// whole page the app draws its own way: the Lists, Shelves and Trees lessons
// write these three, and the Pages lesson the detail.
export function kindScreen(context: RenderContext): Screen {
  const lesson = context.params.lesson ?? 'screens'
  const back: Action = { // The guide opens it with params.back.
    type: 'navigate',
    to: { page: context.params.back ?? 'lesson', params: { lesson } },
  }
  const title = 'Back to the lesson'
  if (context.params.kind === 'grid') {
    const grid = mixesScreen(context)
    const card = { type: 'card' as const, id: 'back', title, action: back }
    return { ...grid, sections: [{ items: [card] }, ...grid.sections] }
  }
  if (context.params.kind === 'tree') {
    const tree = foldersScreen(context)
    if (context.node) return tree // The nodes under the one opened.
    const node = { type: 'node' as const, id: 'back', title,
      icon: 'play' as const, action: back }
    return { ...tree, nodes: [node, ...tree.nodes] }
  }
  // A list: rendered again as the person searches (context.search), and
  // with context.cursor, the nextCursor it gave, when they reach its end.
  const list = stationsScreen(context)
  if (context.cursor || context.search) return list
  const row = { type: 'row' as const, id: 'back', title, icon: 'play' as const,
    action: back }
  return { ...list, sections: [{ items: [row] }, ...list.sections] }
}
// #endregion
