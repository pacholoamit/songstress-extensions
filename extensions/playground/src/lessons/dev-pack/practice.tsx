// The live part: the four steps from a folder to a release, each as the
// commands it runs, for the version and the layout the person gives.

import { parseVersion } from 'songstress/manifest'
import { Segmented, Text, TextInput, useEffect, useState } from 'songstress/ui'
import { TryIt } from '../../kit/TryIt'
import type { PracticeProps } from '../../kit/types'
import { Example, type Layout, type Step } from './example'

const ID = 'you.night-radio'

/** What each step does, in a sentence or two. */
const DOES: Readonly<Record<Step, (archive: string) => string>> = {
  build: () => 'Builds dist/client.js and dist/server.js from src/: one script an entry, everything it imports inside it.',
  pack: (archive) => `Builds, then writes ${archive}: what a release carries and a server installs from a file.`,
  dev: () =>
    'Pushes it to your server as a development install, seen by you alone, again on every save, and prints its log. SONGSTRESS_SERVER and SONGSTRESS_EMAIL may stand for the options, and SONGSTRESS_TOKEN, an admin’s session, for the password.',
  release: (archive) => `The tag starts the release workflow the starter wrote: a GitHub release that carries ${archive}.`,
}

const TITLES: Readonly<Record<Step, string>> = { build: 'Build', pack: 'Pack', dev: 'Dev', release: 'Release' }
const COUNT = ['One', 'Two', 'Three', 'All four'] as const

export function Practice({ meet, note }: PracticeProps) {
  const [step, setStep] = useState<Step>('build')
  const [opened, setOpened] = useState<readonly Step[]>(['build'])
  const [typed, setTyped] = useState('0.1.0')
  const [layout, setLayout] = useState<Layout>('single')
  const version = parseVersion(typed) ? typed : '0.1.0'
  useEffect(() => note(0, `${COUNT[opened.length - 1]} of four seen`), [opened.length])

  const knobs = (
    <>
      <Segmented
        label="Step"
        options={(Object.keys(TITLES) as Step[]).map((value) => ({ value, title: TITLES[value] }))}
        value={step}
        onChange={(value) => {
          const next = value as Step
          setStep(next)
          const now = opened.includes(next) ? opened : [...opened, next]
          setOpened(now)
          return now.length === 4 ? meet(0) : undefined
        }}
      />
      <TextInput label="Version" value={typed} help={parseVersion(typed) ? 'A semantic version' : 'Not a semantic version: the check says VERSION_INVALID'} onChange={setTyped} />
      <Segmented
        label="The repository holds"
        options={[
          { value: 'single', title: 'One extension' },
          { value: 'multi', title: 'Several' },
        ]}
        value={layout}
        onChange={(value) => setLayout(value as Layout)}
      />
    </>
  )
  return (
    <TryIt knobs={knobs}>
      <Text tone="muted">{DOES[step](`${ID}-${version}.songstress`)}</Text>
      <Example step={step} release={{ id: ID, version, layout }} onCopy={(copied) => (copied === 'release' ? meet(1) : undefined)} />
    </TryIt>
  )
}
