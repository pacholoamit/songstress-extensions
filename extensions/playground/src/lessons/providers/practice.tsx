// The live part: the eleven kinds, one at a time (what its code answers, when
// Songstress asks it, and Playground's own declaration of it), with a button
// to the lesson that runs it in place; then a failure, made and read. Three
// kinds seen meet the first row (the one shown first counts); a failure
// picked, the second.

import type { ProviderFailureCode } from 'songstress/client'
import { PROVIDER_KINDS, type ProviderKind } from 'songstress/manifest'
import { Button, Select, Stack, Text, useState } from 'songstress/ui'
import { TryIt } from '../../kit/TryIt'
import type { PracticeProps } from '../../kit/types'
import { Failure, TELLS } from './example'
import { declared, KINDS } from './kinds'

const SEEN = ['One', 'Two']

export function Practice({ meet, note }: PracticeProps) {
  const [kind, setKind] = useState<ProviderKind>('search')
  const [seen, setSeen] = useState<readonly ProviderKind[]>(['search'])
  const [code, setCode] = useState<ProviderFailureCode | undefined>(undefined)
  const facts = KINDS[kind]
  const pick = (next: string) => {
    const picked = next as ProviderKind
    setKind(picked)
    const now = seen.includes(picked) ? seen : [...seen, picked]
    setSeen(now)
    if (now.length >= 3) return meet(0)
    note(0, `${SEEN[now.length - 1]} of three kinds seen`)
    return undefined
  }
  const fail = (next: string) => {
    setCode(next as ProviderFailureCode)
    return meet(1)
  }
  const knobs = (
    <>
      <Select label="Kind" value={kind} options={PROVIDER_KINDS.map((value) => ({ value, title: value }))} onChange={pick} />
      <Select label="A failure" value={code} placeholder="Pick a code" options={Object.keys(TELLS).map((value) => ({ value, title: value }))} onChange={fail} />
    </>
  )
  return (
    <TryIt knobs={knobs}>
      <Stack gap="medium">
        <Stack key={`kind-${kind}`} gap="small">
          <Text style="heading">{kind}</Text>
          <Text>{`Code answers ${facts.answers}.`}</Text>
          <Text tone="muted">{`${facts.asked}.`}</Text>
          <Text style="code">{declared(kind)}</Text>
          {facts.lesson ? (
            <Button title={`Run it in ${facts.lesson.title}`} icon="play" emphasis="secondary" onPress={{ type: 'navigate', to: { page: 'lesson', params: { lesson: facts.lesson.id } } }} />
          ) : null}
        </Stack>
        {code ? <Failure key={`failure-${code}`} code={code} /> : <Text key="no-failure" tone="muted">Pick a failure code to make one and read it.</Text>}
      </Stack>
    </TryIt>
  )
}
