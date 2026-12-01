// The live part: the picture from each source and in each shape, and the
// cover of the album playing. The album comes from the player (usePlayer),
// which answers only once Playground may follow what the member plays; until
// then the example shows its empty state. Every source drawn meets the first
// row, every shape the second.

import { Segmented, usePlayer, useEffect, useState } from 'songstress/ui'
import type { PracticeProps } from '../../kit/types'
import { TryIt } from '../../kit/TryIt'
import { Example, type Shape, type Source, SOURCES } from './example'

const SOURCE_OPTIONS: { value: Source; title: string }[] = [
  { value: 'address', title: 'An address' },
  { value: 'asset', title: 'An asset' },
  { value: 'file', title: 'A file' },
]
const SHAPES: readonly Shape[] = ['square', 'wide', 'circle']
const SAID = ['', 'One', 'Two', 'All three'] as const

export function Practice({ meet, note }: PracticeProps) {
  const [source, setSource] = useState<Source>('asset')
  const [shape, setShape] = useState<Shape>('wide')
  const [sources, setSources] = useState<readonly Source[]>(['asset'])
  const [shapes, setShapes] = useState<readonly Shape[]>(['wide'])
  const albumId = usePlayer()?.song?.albumId ?? undefined
  useEffect(() => note(0, `${SAID[sources.length]} of three sources drawn`), [sources.length])
  useEffect(() => note(1, `${SAID[shapes.length]} of three shapes drawn`), [shapes.length])

  const pickSource = (value: string) => {
    const now = sources.includes(value as Source) ? sources : [...sources, value as Source]
    setSource(value as Source)
    setSources(now)
    return now.length === 3 ? meet(0) : undefined
  }
  const pickShape = (value: string) => {
    const now = shapes.includes(value as Shape) ? shapes : [...shapes, value as Shape]
    setShape(value as Shape)
    setShapes(now)
    return now.length === 3 ? meet(1) : undefined
  }
  const knobs = [
    <Segmented key="source" label="Source" value={source} options={SOURCE_OPTIONS} onChange={pickSource} />,
    <Segmented key="shape" label="Shape" value={shape} options={SHAPES.map((value) => ({ value, title: value }))} onChange={pickShape} />,
  ]
  return (
    <TryIt knobs={knobs} line={`<Image source={${JSON.stringify(SOURCES[source])}} shape="${shape}" />`}>
      <Example source={source} shape={shape} albumId={albumId} />
    </TryIt>
  )
}
