// #region example
import type { Action } from 'songstress'
import { DatePicker, Stack, Text, useState } from 'songstress/ui'

// A day is text, YYYY-MM-DD: no time of day and no time zone.
const DAY = 86_400_000
const dayOf = (day: string) => Date.parse(`${day}T00:00:00Z`) / DAY

export function Example({ minimum, maximum, onPick }: {
  minimum?: string
  maximum?: string
  // How Playground hears the day chosen.
  onPick?: (day: string) => Action | void
}) {
  const [day, setDay] = useState<string | undefined>(undefined)
  const night = day && minimum ? dayOf(day) - dayOf(minimum) + 1 : 0
  const help = minimum && maximum
    ? `The tour plays every night from ${minimum} to ${maximum}.`
    : undefined
  return (
    <Stack gap="small">
      <DatePicker label="Concert night" value={day} help={help}
        minimum={minimum} maximum={maximum}
        onChange={(next) => {
          setDay(next)
          return onPick?.(next)
        }} />
      <Text tone="muted">
        {!day ? 'No night chosen yet'
          : night > 0 ? `${day}, night ${night} of the tour` : day}
      </Text>
    </Stack>
  )
}
// #endregion
