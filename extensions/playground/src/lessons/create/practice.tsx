// The live part: the command, made from the template, the layout and the id
// the person picks. An id is held to the manifest's own rule as it is typed;
// the command uses it once it passes.

import { validateManifest } from 'songstress/manifest'
import { Segmented, Select, TextInput, useState } from 'songstress/ui'
import { TryIt } from '../../kit/TryIt'
import type { PracticeProps } from '../../kit/types'
import { Example } from './example'
import { type Layout, type Template, TEMPLATES } from './starter'

const SAMPLE_ID = 'you.night-radio'

/** What the manifest's checks say of an id, when they refuse it. */
function idProblem(id: string): string | undefined {
  const manifest = { manifestVersion: 1, id, name: 'Night Radio', version: '0.1.0', description: 'A practice manifest.', engines: { songstress: '^0.1.0' } }
  return validateManifest(manifest).issues.find((issue) => issue.pointer === '/id')?.message
}

export function Practice({ meet }: PracticeProps) {
  const [template, setTemplate] = useState<Template>('server')
  const [layout, setLayout] = useState<Layout>('single')
  const [typed, setTyped] = useState('')
  const problem = typed === '' ? undefined : idProblem(typed)
  const id = typed !== '' && !problem ? typed : SAMPLE_ID
  const knobs = (
    <>
      <Select
        label="Template"
        options={TEMPLATES.map((name) => ({ value: name, title: name }))}
        value={template}
        onChange={(value) => {
          setTemplate(value as Template)
          return meet(0)
        }}
      />
      <Segmented
        label="Layout"
        options={[
          { value: 'single', title: 'One extension' },
          { value: 'multi', title: 'Several' },
        ]}
        value={layout}
        onChange={(value) => setLayout(value as Layout)}
      />
      <TextInput
        label="Your id"
        value={typed}
        placeholder={SAMPLE_ID}
        help={problem ?? 'publisher.name: your GitHub user or organisation, then a name'}
        onChange={(value) => {
          setTyped(value)
          return value !== '' && value !== SAMPLE_ID && !idProblem(value) ? meet(1) : undefined
        }}
      />
    </>
  )
  return (
    <TryIt knobs={knobs}>
      <Example template={template} layout={layout} id={id} onCopy={() => meet(2)} />
    </TryIt>
  )
}
