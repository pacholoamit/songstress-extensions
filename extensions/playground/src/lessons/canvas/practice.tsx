// The live part: a canvas that answers taps, drawn with a 2D context or a
// WebGL 2 one. Three taps on the 2D canvas meet the first row; a tap on the
// WebGL 2 one the second.

import { Segmented, Stack, Text, useEffect, useState } from 'songstress/ui'
import { propsLine } from '../../kit/propsLine'
import { TryIt } from '../../kit/TryIt'
import type { PracticeProps } from '../../kit/types'
import { Example } from './example'
import { WebGlExample } from './webgl'

type Context = '2d' | 'webgl2'

const CONTEXTS = [
  { value: '2d', title: '2D' },
  { value: 'webgl2', title: 'WebGL 2' },
]

export function Practice({ meet }: PracticeProps) {
  const [context, setContext] = useState<Context>('2d')
  const [taps, setTaps] = useState<Record<Context, number>>({ '2d': 0, webgl2: 0 })
  useEffect(() => {
    if (taps['2d'] >= 3) meet(0)
    if (taps.webgl2 >= 1) meet(1)
  }, [taps])
  const onTap = () => setTaps((was) => ({ ...was, [context]: was[context] + 1 }))
  const knobs = <Segmented label="Context" value={context} options={CONTEXTS} onChange={(value) => setContext(value as Context)} />
  return (
    <TryIt knobs={knobs} line={propsLine('Canvas', context === '2d' ? { height: 160 } : { context, height: 160 })}>
      <Stack gap="small">
        {context === '2d' ? <Example key="2d" onTap={onTap} /> : <WebGlExample key="webgl2" onTap={onTap} />}
        <Text tone="muted">{`Taps: ${taps['2d']} on 2D, ${taps.webgl2} on WebGL 2`}</Text>
      </Stack>
    </TryIt>
  )
}
