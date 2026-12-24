// Home in the app's pages: drawn by client code, live as progress changes on
// any device, its search answering as the person types. Its order is
// HomeLayout's, which the guide's home shares.

import { confirmed, SearchField, Skeleton, useHydrated, useSetting, useState, useStore } from 'songstress/ui'
import { Contents, Found } from './Contents'
import { Hero } from './Hero'
import { HomeLayout, RESET_QUESTION } from './HomeLayout'
import { progress } from './progress'
import { resetAll } from './reset'
import { WORDS } from './words'

export function HomePage() {
  const ready = useHydrated(progress)
  const done = useStore(progress, (state) => state.done)
  const welcome = useSetting<string>('welcome')
  const [query, setQuery] = useState('')
  return (
    <HomeLayout
      welcome={welcome}
      hero={ready ? <Hero done={done} /> : <Skeleton key="hero" shape="card" />}
      find={<SearchField key="find" label={WORDS.findLabel} placeholder={WORDS.findPlaceholder} value={query} onChange={setQuery} />}
      shown={query.trim() === '' ? <Contents done={done} /> : <Found query={query} done={done} />}
      onReset={confirmed(RESET_QUESTION, () => resetAll())}
    />
  )
}
