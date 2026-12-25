// The course's words, held to its rules (the shape's section 7): plain,
// sentence case, no dashes, nothing that sells; each lesson short enough to
// read in a minute; each code region short enough to read on a phone.

import { readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { shownOf } from '../src/kit/region'
import { NEEDS, WORDS } from '../src/kit/words'
import { LESSONS } from '../src/lessons/index'
import { TRACKS } from '../src/lessons/tracks'

const ROOT = fileURLToPath(new URL('..', import.meta.url))

/** Words that sell or soothe rather than say. */
const BANNED = /\b(simply|just|easy|easily|powerful|seamless(ly)?|unlock|leverage|elevate|magic(al)?)\b/i

/** Proper names a title or a row may carry inside a sentence. */
const PROPER = new Set(['Songstress', "Songstress's", 'Playground', 'JSX', 'API', 'Mac', 'macOS', 'Return', 'Activity', 'Settings', 'Manage', 'Privacy'])

/** The docs pages a lesson may point to (songstress.app/docs/develop/...). */
const DOCS_PAGES = new Set(
  [
    '',
    'quickstart',
    'playground',
    'ai-agents',
    'guidelines',
    'manifest',
    'permissions',
    'commands',
    'interface',
    'components',
    'components/layout',
    'components/content',
    'components/controls',
    'components/collections',
    'components/library',
    'state',
    'sidebar',
    'overlays',
    'canvas',
    'views',
    'status-and-context',
    'hooks',
    'jobs-and-routes',
    'data',
    'providers',
    'themes',
    'api',
    'cli',
    'testing',
    'publish',
    'examples',
    'versions',
    'validation',
  ].map((page) => (page === '' ? '/docs/develop' : `/docs/develop/${page}`)),
)

/** Every file of the extension that holds words: its code, manifest, scripts, tests and notes. */
function filesOf(folder: string): string[] {
  return readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && /\.(ts|tsx|json|md|html|css)$/.test(entry.name))
    .map((entry) => join(entry.parentPath, entry.name))
    .filter((file) => !/(^|\/)(node_modules|dist)\//.test(relative(folder, file)))
}

/** Each string a person reads in a lesson, with where it is. */
function wordsOf(lesson: (typeof LESSONS)[number]): [string, string][] {
  return [
    ['title', lesson.title],
    ...lesson.explain.map((text, index): [string, string] => [`explain ${index + 1}`, text]),
    ...lesson.do.map((row, index): [string, string] => [`do ${index + 1}`, row.text]),
    ...lesson.docs.map((link): [string, string] => ['docs', link.title]),
    ...lesson.code.map((part): [string, string] => ['code tab', part.tab]),
    ...(lesson.elsewhere ? ([['elsewhere', lesson.elsewhere.title], ['elsewhere', lesson.elsewhere.text]] as [string, string][]) : []),
  ]
}

/** A code tab may be titled by the file it shows: a name with an extension the lessons' files have. */
const FILE_NAME = /^[\w.-]+\.(json|ts|tsx|css|html)$/

/** A code tab's title: the file's name, or words in sentence case. */
const tabTitle = (tab: string) => FILE_NAME.test(tab) || sentenceCase(tab)

/** Sentence case: each sentence starts with a capital, then lower case but for proper names, API names and quoted titles. */
function sentenceCase(text: string): boolean {
  return text.split(/(?<=[.:?])\s+/).every((sentence) => {
    const [first = '', ...rest] = sentence.split(/\s+/)
    if (!/^[A-Z0-9`"]/.test(first)) return false
    // A place in the apps is named as the apps name it: Settings ▸ Extensions ▸ Playground.
    return rest.every((word, at) => !/^[A-Z][a-z]/.test(word) || PROPER.has(word.replace(/[.,:;]$/, '')) || /^[`"]/.test(word) || (at === 0 ? first : rest[at - 1]) === '▸')
  })
}

/** The pages' own words, those made from a number or a reason too; the command Finish shows is code, not a sentence. */
const shared: string[] = [
  ...[...Object.values(WORDS), ...Object.values(NEEDS)].flatMap((value) => (typeof value === 'string' && value !== WORDS.createCommand ? [value] : [])),
  WORDS.heroText(90),
  WORDS.guideHeroText(90),
  NEEDS.memberText('A reason.'),
  NEEDS.adminText('A reason.'),
]

/** What the Marketplace and the install screen show a person: the listing's words and each permission's reason. */
const listing: string[] = (() => {
  const manifest = JSON.parse(readFileSync(join(ROOT, 'songstress.json'), 'utf8')) as {
    description: string
    about: string[]
    useCases: string[]
    howItWorks: string[]
    permissions: Record<string, { reason: string }>
  }
  const reasons = Object.values(manifest.permissions).map((permission) => permission.reason)
  return [manifest.description, ...manifest.about, ...manifest.useCases, ...manifest.howItWorks, ...reasons]
})()

describe('the words', () => {
  it('have no em dash or en dash, in any file of the extension', () => {
    const dashed = filesOf(ROOT).filter((file) => /[\u2013\u2014]/.test(readFileSync(file, 'utf8')))
    expect(dashed.map((file) => relative(ROOT, file))).toEqual([])
  })

  it('never exclaim, sell, or number a step or a lesson', () => {
    const all = [...LESSONS.flatMap((lesson) => wordsOf(lesson).map(([where, text]) => `${lesson.id} ${where}: ${text}`)), ...shared, ...TRACKS.map((track) => track.title), ...listing]
    expect(all.filter((text) => /!/.test(text) || BANNED.test(text) || /\b(Step|Lesson) \d/.test(text))).toEqual([])
  })

  it('are in sentence case: titles, rows, tabs, tracks and the pages', () => {
    const titled = [
      ...LESSONS.flatMap((lesson) => [lesson.title, ...lesson.do.map((row) => row.text), ...lesson.docs.map((link) => link.title)]),
      ...TRACKS.map((track) => track.title),
      ...shared,
    ]
    expect(titled.filter((text) => !sentenceCase(text))).toEqual([])
  })

  it('title a code tab by the file it shows, or in sentence case', () => {
    expect(LESSONS.flatMap((lesson) => lesson.code.map((part) => part.tab)).filter((tab) => !tabTitle(tab))).toEqual([])
    expect(['songstress.json', 'server.ts', 'Component'].every(tabTitle)).toBe(true)
    expect(['songstress json', 'the component'].some(tabTitle)).toBe(false)
  })
})

describe('each lesson', () => {
  for (const lesson of LESSONS) {
    describe(lesson.id, () => {
      it('has a title of one to three words', () => {
        expect(lesson.title.split(/\s+/).length).toBeLessThanOrEqual(3)
      })

      it('explains in one to three paragraphs, 90 words at most', () => {
        expect(lesson.explain.length).toBeGreaterThanOrEqual(1)
        expect(lesson.explain.length).toBeLessThanOrEqual(3)
        expect(lesson.explain.join(' ').split(/\s+/).length).toBeLessThanOrEqual(90)
      })

      it('asks one to three things to do, each a sentence of ten words at most', () => {
        expect(lesson.do.length).toBeGreaterThanOrEqual(1)
        expect(lesson.do.length).toBeLessThanOrEqual(3)
        for (const row of lesson.do) {
          expect(row.text.split(/\s+/).length, row.text).toBeLessThanOrEqual(10)
          expect(row.text, row.text).toMatch(/\.$/)
        }
      })

      it('points to pages of the docs that exist', () => {
        expect(lesson.docs.length).toBeGreaterThanOrEqual(1)
        expect(lesson.docs.map((link) => link.path.split('#')[0]).filter((path) => !DOCS_PAGES.has(path ?? ''))).toEqual([])
      })

      it('shows code that reads on a phone: 45 lines, 80 columns and 2,000 characters at most a region', () => {
        for (const part of lesson.code) {
          const text = readFileSync(join(ROOT, 'src/lessons', lesson.id, part.file), 'utf8')
          const shown = shownOf(part, text)
          const lines = shown.split('\n')
          expect(lines.length, part.tab).toBeLessThanOrEqual(45)
          expect(lines.filter((line) => line.length > 80), part.tab).toEqual([])
          expect(shown.length, part.tab).toBeLessThanOrEqual(2000)
          expect(shown.split('\n').filter((line) => /\/\/.*/.test(line) && BANNED.test(line)), part.tab).toEqual([])
        }
      })
    })
  }
})
