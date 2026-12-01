// Home: the admin's line for every member (when set), the hero, the search,
// the contents, and at the foot starting again and Playground's page of the
// docs. No marketing, no version line, no labels over headings.

import { Button, confirmed, HStack, SearchField, Skeleton, Stack, Text, useHydrated, useSetting, useState, useStore } from 'songstress/ui'
import { Contents, Found } from './Contents'
import { Hero } from './Hero'
import { progress } from './progress'
import { resetAll } from './reset'
import { PLAYGROUND_DOCS, WORDS } from './words'

export function HomePage() {
  const ready = useHydrated(progress)
  const done = useStore(progress, (state) => state.done)
  const welcome = useSetting<string>('welcome')
  const [query, setQuery] = useState('')
  return (
    <Stack gap="large">
      {welcome ? <Text tone="muted">{welcome}</Text> : null}
      {ready ? <Hero done={done} /> : <Skeleton key="hero" shape="card" />}
      <Stack gap="medium">
        <SearchField key="find" label={WORDS.findLabel} placeholder={WORDS.findPlaceholder} value={query} onChange={setQuery} />
        {query.trim() === '' ? <Contents done={done} /> : <Found query={query} done={done} />}
      </Stack>
      <HStack gap="small" wrap>
        <Button
          key="reset"
          title={WORDS.reset}
          emphasis="quiet"
          onPress={confirmed({ title: WORDS.resetTitle, message: WORDS.resetMessage, confirm: WORDS.resetConfirm, destructive: true }, () => resetAll())}
        />
        <Button key="in-docs" title={WORDS.inTheDocs} emphasis="quiet" onPress={{ type: 'openUrl', url: PLAYGROUND_DOCS }} />
      </HStack>
    </Stack>
  )
}
