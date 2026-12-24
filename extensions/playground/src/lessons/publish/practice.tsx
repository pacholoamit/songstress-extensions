// The live part: the page's text the person writes, drawn as every app and
// songstress.app draw it; under it, what a listing asks for and shows, from
// the SDK's own lists.

import {
  CATEGORIES,
  LISTING_FIELDS,
  LISTING_LICENSES,
  LISTING_MIN_SCREENSHOTS,
  PLATFORMS,
} from 'songstress/manifest'
import { parseProse } from 'songstress/prose'
import { Section, Stack, Table, TextInput, useState } from 'songstress/ui'
import { TryIt } from '../../kit/TryIt'
import type { PracticeProps } from '../../kit/types'
import { blocksOf, Example } from './example'

const START = 'Night Radio plays something quiet from your library when the evening comes, **and stops at midnight**.'

/** Each field of a listing: what it holds, the six a listing needs first. */
const FIELDS: Readonly<Record<string, string>> = {
  license: `One of the ${LISTING_LICENSES.length} the Marketplace lists, ${LISTING_LICENSES[0]} among them`,
  repository: 'Its repository on GitHub: https://github.com/owner/name',
  categories: `One of ${CATEGORIES.length}: ${CATEGORIES.slice(0, 3).join(', ')} and more`,
  icon: 'A square PNG',
  screenshots: `${LISTING_MIN_SCREENSHOTS} to 6 pictures of it at work`,
  about: 'The page’s description: blocks of prose, as above',
  useCases: 'What people use it for, a line each',
  howItWorks: 'What it asks its service, what it keeps, what it changes',
  homepage: 'Its own site, an https address',
  demo: 'Where it can be seen at work',
  support: 'Where people ask for help',
  sponsor: 'Where people can pay for its work',
  keywords: 'Words people search for',
  banner: 'A wide picture, 16 by 9, for the top of its page',
  platforms: `The apps it is made for: ${PLATFORMS.join(', ')}`,
}

export function Practice({ meet }: PracticeProps) {
  const [text, setText] = useState(START)
  const knobs = (
    <TextInput
      label="About"
      multiline
      value={text}
      help="A line a block: ## a heading, - an item, **bold**, *emphasis*, `code`, [a link](https://songstress.app)"
      onChange={(value) => {
        setText(value)
        const read = parseProse(blocksOf(value))
        const heading = read.some((block) => block.kind === 'heading') ? meet(0) : undefined
        const list = read.some((block) => block.kind === 'list' && block.items.length >= 2) ? meet(1) : undefined
        return list ?? heading
      }}
    />
  )
  return (
    <Stack gap="medium">
      <TryIt knobs={knobs}>
        <Example text={text} />
      </TryIt>
      <Section title="What a listing holds">
        <Table
          columns={[
            { id: 'field', title: 'Field' },
            { id: 'holds', title: 'What it holds' },
            { id: 'needed', title: 'A listing needs it' },
          ]}
          rows={Object.entries(FIELDS).map(([field, holds]) => ({
            id: field,
            cells: [field, holds, (LISTING_FIELDS as readonly string[]).includes(field) ? 'Yes' : 'No'],
          }))}
        />
      </Section>
    </Stack>
  )
}
