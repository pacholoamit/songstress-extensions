// The live part: a range the person writes, held against hosts of several
// API versions and against this server's own, which host.info() answers.

import { songstress } from 'songstress/client'
import { Skeleton, TextInput, useAsync, useState } from 'songstress/ui'
import { TryIt } from '../../kit/TryIt'
import type { PracticeProps } from '../../kit/types'
import { Example, takes } from './example'

export function Practice({ meet }: PracticeProps) {
  const [range, setRange] = useState('^0.1.0')
  const here = useAsync(() => songstress.host.info(), []).data?.apiVersion
  const knobs = (
    <TextInput
      label="API range"
      value={range}
      help="engines.songstress: ^0.1.4, ~1.2.0, >=0.1.10, >=1.2.0 <2.0.0 or 0.1.16"
      onChange={(value) => {
        setRange(value)
        const runs = here === undefined ? null : takes(value, here)
        return runs === null ? undefined : meet(runs ? 0 : 1)
      }}
    />
  )
  return <TryIt knobs={knobs}>{here === undefined ? <Skeleton shape="text" count={4} /> : <Example range={range} here={here} />}</TryIt>
}
