// #region example
import { Button, Progress, Stack, Text, useStored } from 'songstress/ui'

// Where the job keeps its place: your part of Playground's store.
export interface Place {
  slice: number
  // Another member's run was going when you pressed.
  ahead?: boolean
}

export const SLICES = 3

const labelOf = (place: Place | null) =>
  place === null ? 'Not started'
    : place.ahead ? 'Another member’s run is ahead: start again when it ends'
    : place.slice === 0 ? 'Waiting for its first slice'
    : `Slice ${place.slice} of ${SLICES}`

export function Example() {
  const [place] = useStored<Place | null>('lesson/jobs', null)
  return (
    <Stack gap="small">
      <Progress value={(place?.slice ?? 0) / SLICES} label={labelOf(place)} />
      <Button title="Start the practice job" icon="play"
        onPress={{ type: 'invoke', command: 'jobs-start' }} />
      <Text tone="muted">While it runs it shows in Activity too.</Text>
    </Stack>
  )
}
// #endregion
