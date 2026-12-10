// The live part: the looks the lesson's listener (client.ts) heard since the
// lesson listens, which it does from the page's first showing on; it hears
// on every page, Settings ▸ Appearance too. The practice theme heard meets
// the first row; another look after it, the second. Then Playground's
// practice theme file, as the server reads it.

import { Stack, useEffect, useStore } from 'songstress/ui'
import { TryIt } from '../../kit/TryIt'
import type { PracticeProps } from '../../kit/types'
import { Example, PRACTICE } from './example'
import { TheFile } from './file'
import { looks } from './looks'

export function Practice({ meet, met }: PracticeProps) {
  const heard = useStore(looks, (state) => state.events)
  useEffect(() => looks.getState().listen(true), [])
  useEffect(() => {
    // Newest first: what came after the practice theme is before it here.
    const at = heard.findIndex((look) => look.theme === PRACTICE)
    if (at >= 0) meet(0)
    const after = at >= 0 ? heard.slice(0, at) : met.includes(0) ? heard : []
    if (after.some((look) => look.theme !== PRACTICE)) meet(1)
  }, [heard])
  return (
    <TryIt>
      <Stack gap="large">
        <Example />
        <TheFile />
      </Stack>
    </TryIt>
  )
}
