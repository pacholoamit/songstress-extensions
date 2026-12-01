// What `npm create songstress-extension` writes for each template, as its
// own source says (create-songstress-extension, src/templates.ts and
// src/files.ts): each template's parts, what each part does, and the files
// every repository gets around them. The starter is not in this repository,
// so its facts are kept here; they change only with the starter.

/** The starter's templates, in the order its --help lists them. */
export const TEMPLATES = ['server', 'client', 'page', 'components', 'overlay', 'view', 'provider', 'theme', 'full'] as const
export type Template = (typeof TEMPLATES)[number]

/** One extension a repository, or several, each in a folder named by its id. */
export type Layout = 'single' | 'multi'

/** What each template starts with, as the starter's question says it. */
export const HINTS: Readonly<Record<Template, string>> = {
  server: 'Code on the server: hooks, a setting and a command.',
  client: 'Code in each app: a hook and a status item in the player.',
  page: 'A page of its own, in the sidebar, drawn by every app.',
  components: 'A page drawn from components, in JSX, with state, in each app.',
  overlay: 'A box above the app, from components, placed by the person.',
  view: 'Your own HTML and CSS inside the app, its code in a worker.',
  provider: 'A source Songstress asks: lyrics from a service.',
  theme: 'A look for every app, with no code.',
  full: 'Server and app code, two pages, a status item, a job, a route.',
}

type Part = 'plays' | 'recent' | 'lyrics' | 'daily' | 'listening' | 'counter' | 'pet' | 'scope' | 'notes'

/** Each part: the file of its code, the entry that loads it, and what it does. A test sits beside each. */
const PARTS: Readonly<Record<Part, { file: string; side: 'server' | 'client'; says: string }>> = {
  plays: { file: 'src/plays.ts', side: 'server', says: 'Counts what each member plays' },
  recent: { file: 'src/recent.ts', side: 'server', says: 'A page of the songs played lately' },
  lyrics: { file: 'src/lyrics.ts', side: 'server', says: 'A source of lyrics, from a service' },
  daily: { file: 'src/daily.ts', side: 'server', says: 'A job that closes each day, and a route' },
  listening: { file: 'src/listening.ts', side: 'client', says: 'A status item in the player' },
  counter: { file: 'src/counter.tsx', side: 'client', says: 'A page drawn from components, with state' },
  pet: { file: 'src/pet.tsx', side: 'client', says: 'An overlay above the app, from components' },
  scope: { file: 'src/scope.ts', side: 'client', says: 'Client code that posts to an in-app view' },
  notes: { file: 'src/notes.ts', side: 'server', says: 'Notes and pictures kept as files' },
}

const STARTERS: Readonly<Record<Exclude<Template, 'theme'>, readonly Part[]>> = {
  server: ['plays'],
  client: ['listening'],
  page: ['recent'],
  components: ['counter'],
  overlay: ['pet'],
  view: ['scope'],
  provider: ['lyrics'],
  full: ['plays', 'recent', 'daily', 'listening', 'counter', 'notes'],
}

/** A file the starter writes, and what it is. */
export interface Written {
  readonly path: string
  readonly says: string
}

/** The files that matter of what a template writes, where it writes them. */
export function filesOf(template: Template, layout: Layout, id: string): Written[] {
  const folder = layout === 'multi' ? `${id}/` : ''
  const own: Written[] = [{ path: 'songstress.json', says: 'What it adds, and what it asks for' }]
  if (template === 'theme') {
    own.push({ path: `themes/${id.split('.')[1] ?? 'theme'}.json`, says: 'A dark and a light look' })
  } else {
    const parts = STARTERS[template].map((part) => PARTS[part])
    for (const side of ['server', 'client'] as const) {
      if (parts.some((part) => part.side === side)) own.push({ path: `src/${side}.ts`, says: `The ${side} entry: it loads the parts` })
    }
    own.push(...parts.map((part) => ({ path: part.file, says: `${part.says}, its test beside it` })))
  }
  return [
    ...own.map((file) => ({ ...file, path: `${folder}${file.path}` })),
    { path: '.github/workflows/', says: 'Checks every push, releases every tag' },
    { path: '.claude/skills/songstress-extensions/', says: 'The SDK’s skill, for a coding agent' },
  ]
}
