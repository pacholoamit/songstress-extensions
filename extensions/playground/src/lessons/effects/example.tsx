// #region example
import {
  MOUNT_INTERVAL, Slider, Stack, Switch, Text, useCallback, useEffect,
  useMemo, useState,
} from 'songstress/ui'

export function Example({ onTick, onCleanup }: {
  // How Playground hears a tick, and a cleanup.
  onTick?: (ticks: number) => void
  onCleanup?: () => void
}) {
  const [on, setOn] = useState(false)
  const [tempo, setTempo] = useState(120)
  const [ticks, setTicks] = useState(0)
  // Worked out again only when the tempo changes.
  const every = useMemo(() => Math.round(60_000 / tempo), [tempo])
  // One function for every draw: what is handed it need not change.
  const toggle = useCallback((next: boolean) => setOn(next), [])
  useEffect(() => {
    if (!on) return undefined
    const timer = setInterval(() => setTicks((was) => was + 1), every)
    // Runs when it stops, before the tempo changes it, and when the page goes.
    return () => {
      clearInterval(timer)
      onCleanup?.()
    }
  }, [on, every])
  useEffect(() => {
    if (ticks > 0) onTick?.(ticks)
  }, [ticks])
  return (
    <Stack gap="small">
      <Switch label="Tick" value={on} onChange={toggle} />
      <Slider label="Tempo" value={tempo} minimum={60} maximum={240}
        step={10} onChange={setTempo} />
      <Text style="title">{ticks === 1 ? '1 tick' : `${ticks} ticks`}</Text>
      <Text tone="muted">
        {`One every ${every} ms, drawn at most every ${MOUNT_INTERVAL} ms`}
      </Text>
    </Stack>
  )
}
// #endregion
