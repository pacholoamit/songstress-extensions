// #region example
import { Button, Progress, Stack, Text, useStored } from 'songstress/ui'
import type { Place } from './server'
import { SONGS } from './songs'

const HOUR = 3600

export function Example() {
  // What the command kept for you, live: each slice shows as it lands.
  const [place] = useStored<Place | null>('lesson/crashes', null)
  const songs = place?.songs ?? 0
  return (
    <Stack gap="small">
      <Button title="Add up 300 songs" icon="server"
        disabled={songs === SONGS}
        onPress={{ type: 'invoke', command: 'crashes-work' }} />
      <Progress value={songs / SONGS} label={songs === 0
        ? 'Nothing added up yet' : `${songs} of ${SONGS} songs added up`} />
      {place && songs === SONGS ? (
        <Text>
          {`They play for ${Math.round(place.seconds / HOUR)} hours`}</Text>
      ) : null}
    </Stack>
  )
}
// #endregion
