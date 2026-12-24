import type { RenderContext, TreeNode, TreeScreen } from 'songstress'
import { LATER } from './example'

const folder = (id: string, title: string): TreeNode =>
  ({ type: 'node', id, title, icon: 'folder', expandable: true })
const leaf = (title: string): TreeNode =>
  ({ type: 'node', id: title, title, icon: 'music' })

// The same folders as a whole page: a tree screen. Each node that holds
// more is `expandable`; as the person opens one, the page is rendered again
// with its id in context.node, and answers the nodes under it alone. The
// web and desktop apps open it in place, the phones as a page of its own.
export function foldersScreen(context: RenderContext): TreeScreen {
  const under: Record<string, TreeNode[]> = {
    music: [folder('albums', 'Albums')],
    albums: [leaf('First light')],
    shared: LATER.map(leaf),
  }
  const nodes = context.node
    ? (under[context.node] ?? [])
    : [folder('music', 'Music'), folder('shared', 'Shared with you')]
  return {
    type: 'tree',
    nodes,
    empty: { title: 'Nothing in this folder', icon: 'folder' },
  }
}
