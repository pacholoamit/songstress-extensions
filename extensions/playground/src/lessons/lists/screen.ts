import type { ListScreen, RenderContext } from 'songstress'
import { STATIONS } from './example'

const PAGE = 5

// The same stations as a whole page: a list screen, answered by a page's
// renderer. The app draws the search field and renders again as the person
// types (context.search), and again for more at the end (context.cursor).
export function stationsScreen(context: RenderContext): ListScreen {
  const typed = (context.search ?? '').trim().toLowerCase()
  const found = STATIONS.filter((name) => name.toLowerCase().includes(typed))
  const from = Number(context.cursor ?? 0)
  const next = from + PAGE
  return {
    type: 'list',
    sections: [{
      title: from === 0 ? 'Stations' : undefined,
      items: found.slice(from, next).map((name) => ({
        type: 'row',
        id: name,
        title: name,
        icon: 'radio',
        action: { type: 'toast', message: `Tuned to ${name}` },
      })),
    }],
    search: { placeholder: 'A station' },
    empty: { title: 'No station by that name', icon: 'radio' },
    nextCursor: next < found.length ? String(next) : undefined,
  }
}
