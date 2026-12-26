// Reading a drawn tree as a person reads the page, for the lessons' tests and
// the walk: its words in order, and its nodes.

/** A node of a drawn tree: an object with a `type`. */
export type DrawnNode = { readonly type: string; readonly [field: string]: unknown }

/** Every node of a tree, depth first, in the order the page shows them. */
export function nodesOf(tree: unknown): DrawnNode[] {
  if (Array.isArray(tree)) return tree.flatMap(nodesOf)
  if (typeof tree !== 'object' || tree === null) return []
  const own = typeof (tree as { type?: unknown }).type === 'string' ? [tree as DrawnNode] : []
  return [...own, ...Object.values(tree).flatMap(nodesOf)]
}

/** Every word the page shows, in order: texts, titles, labels, badges. */
export function wordsOf(tree: unknown): string[] {
  return nodesOf(tree).flatMap(wordsIn)
}

/** The lesson page's code section: the files' text, which names what the live part shows. */
export const CODE_KEY = 'the-code'

/** The words of the page outside its code section: what the live part and the lesson show. A step waits for these,
 * never for a name the code happens to hold. */
export function liveWordsOf(tree: unknown): string[] {
  const outside = (at: unknown): DrawnNode[] => {
    if (Array.isArray(at)) return at.flatMap(outside)
    if (typeof at !== 'object' || at === null || (at as { key?: unknown }).key === CODE_KEY) return []
    const own = typeof (at as { type?: unknown }).type === 'string' ? [at as DrawnNode] : []
    return [...own, ...Object.values(at).flatMap(outside)]
  }
  return outside(tree).flatMap(wordsIn)
}

const wordsIn = (node: DrawnNode) => ['title', 'subtitle', 'label', 'text'].flatMap((field) => (typeof node[field] === 'string' ? [node[field] as string] : []))

/** The node a step names: by its key, its id, its label or its title. */
export const named = (tree: unknown, name: string) =>
  nodesOf(tree).find((node) => node.key === name || node.id === name || node.label === name || node.title === name)

/** The rows that are met and still say how far they came ("600 of 900", "Two of three kinds opened"): a finished row
 * says the whole count, or nothing. */
export const stillCounting = (tree: unknown): string[] =>
  nodesOf(tree).flatMap(({ id, leading, subtitle }) => {
    if (!String(id).startsWith('do-') || (leading as DrawnNode | undefined)?.tone !== 'success') return []
    const [says, came, whole] = /^(\S+) of (\S+).*/.exec(String(subtitle ?? '')) ?? []
    return says && came?.toLowerCase() !== whole?.toLowerCase() ? [says] : []
  })

/** Whether the page shows the lesson's Done badge. */
export const showsDone = (tree: unknown) => nodesOf(tree).some((node) => node.type === 'badge' && node.key === 'done')
