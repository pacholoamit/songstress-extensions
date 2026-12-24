/** @jsxImportSource songstress/ui/server */
// Home in the guide, drawn by the server where client code does not run (a
// phone's build from a store, an app older than what runs it): HomeLayout's
// order, as in the app, from what is kept when it is drawn. Every handler is
// an action: the search is sent (guide-find opens the guide again with what
// was searched), and starting again asks first, then runs guide-reset for the
// member.

import { SearchField } from 'songstress/ui'
import { Contents, Found } from '../Contents'
import { Hero } from '../Hero'
import { HomeLayout, RESET_QUESTION } from '../HomeLayout'
import type { ProgressData } from '../met'
import { WORDS } from '../words'

export interface GuideHomeProps {
  readonly progress: ProgressData
  readonly welcome: string | undefined
  /** What was searched: the page's params.find. */
  readonly find: string
}

export function GuideHome({ progress, welcome, find }: GuideHomeProps) {
  const { done } = progress
  return (
    <HomeLayout
      welcome={welcome}
      hero={<Hero done={done} place="guide" />}
      find={<SearchField key="find" label={WORDS.findLabel} placeholder={WORDS.findPlaceholder} value={find} onSubmit={{ type: 'invoke', command: 'guide-find' }} />}
      shown={find.trim() === '' ? <Contents done={done} place="guide" /> : <Found query={find} done={done} place="guide" />}
      onReset={{ type: 'confirm', ...RESET_QUESTION, action: { type: 'invoke', command: 'guide-reset' } }}
    />
  )
}
