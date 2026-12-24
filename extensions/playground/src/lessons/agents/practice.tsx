// The live part: the line that brings the skill into a project, and a
// prompt made from the person's own idea, each ready to copy.

import { Segmented, TextInput, useState } from 'songstress/ui'
import { TryIt } from '../../kit/TryIt'
import type { PracticeProps } from '../../kit/types'
import { Example, type Project } from './example'

const SAMPLE = 'fetches synced lyrics from lrclib.net'

export function Practice({ meet }: PracticeProps) {
  const [project, setProject] = useState<Project>('new')
  const [idea, setIdea] = useState(SAMPLE)
  const knobs = (
    <>
      <Segmented
        label="Your project"
        options={[
          { value: 'new', title: 'A new one' },
          { value: 'existing', title: 'One you have' },
        ]}
        value={project}
        onChange={(value) => setProject(value as Project)}
      />
      <TextInput label="Your idea" value={idea} placeholder={SAMPLE} help="What the extension should do, after “Make a Songstress extension that”" onChange={setIdea} />
    </>
  )
  return (
    <TryIt knobs={knobs}>
      <Example
        project={project}
        idea={idea}
        onCopy={(copied) => {
          if (copied === 'install') meet(0)
          else if (idea.trim() !== '' && idea.trim() !== SAMPLE) meet(1)
        }}
      />
    </TryIt>
  )
}
