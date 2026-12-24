import type { LessonMeta } from '../../kit/types'

const LISTING = ['license', 'repository', 'sponsor', 'homepage', 'demo', 'support', 'about', 'useCases', 'howItWorks', 'categories', 'keywords', 'icon', 'banner', 'screenshots', 'platforms']

export const lesson: LessonMeta = {
  id: 'publish',
  track: 'shipping',
  title: 'The listing',
  covers: [
    'parseProse',
    'proseSpans',
    'proseToMarkdown',
    'CATEGORIES',
    'LISTING_FIELDS',
    'LISTING_LICENSES',
    'LISTING_MIN_SCREENSHOTS',
    'PLATFORMS',
    ...LISTING.map((field) => `manifest:${field}`),
  ],
  runs: { web: true, desktop: true, phone: true, store: false },
  explain: [
    'A listing is your extension’s page in Browse extensions. The Marketplace asks for a licence it lists, the `repository` on GitHub, a category, an `icon`, three to six `screenshots` and an `about`; submit the repository’s link at songstress.app/extensions/submit.',
    'The page’s text is prose: blocks of one line, read as a small part of Markdown. `parseProse` reads them as every app does, and `proseToMarkdown` writes them out.',
    'Write the page’s text below.',
  ],
  do: [{ text: 'Write a heading.' }, { text: 'Write a list of two items.' }],
  code: [{ tab: 'Component', file: 'example.tsx' }],
  docs: [
    { title: 'Package, release and publish', path: '/docs/develop/publish#getting-listed' },
    { title: 'The extension’s page', path: '/docs/develop/manifest#the-extensions-page' },
  ],
  test: [
    { type: 'About', text: 'Night Radio plays quiet songs.\n## How it works\n- It reads what you played\n- It picks the **quiet** ones' },
    { expect: 'text', text: 'Read as a paragraph, a heading, a list of 2.' },
    { expect: 'done' },
  ],
}
