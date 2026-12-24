// #region example
import type { Action } from 'songstress'
import { Progress, Slider, Stack, Text, useState } from 'songstress/ui'

export function Example({ minimum, maximum, step, onSlide }: {
  minimum: number
  maximum: number
  step?: number
  // How Playground hears where it stands.
  onSlide?: (value: number) => Action | void
}) {
  const [level, setLevel] = useState(minimum)
  // A new range keeps the level inside it.
  const value = Math.min(maximum, Math.max(minimum, level))
  // A phone holds the number as a 32-bit float: round what you show.
  const shown = Number(value.toFixed(2))
  const share = (value - minimum) / (maximum - minimum)
  return (
    <Stack gap="small">
      <Slider label="Level" value={value} minimum={minimum}
        maximum={maximum} step={step}
        onChange={(next) => {
          setLevel(next)
          return onSlide?.(next)
        }} />
      <Progress value={share} label={`At ${shown}`} />
      <Text tone="muted">{`${Math.round(share * 100)}% of the way`}</Text>
    </Stack>
  )
}
// #endregion
