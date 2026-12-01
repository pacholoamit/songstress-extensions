// #region example
import type { Action, BannerBlock } from 'songstress'
import { Callout, Empty, Progress, Skeleton, Stack, Text } from 'songstress/ui'

export type Tone = BannerBlock['tone']
const SONGS = 40

export function Example({ read, ring, loading, tone, onRetry }: {
  read: number
  ring: boolean
  loading: boolean
  tone: Tone
  onRetry?: () => Action | void
}) {
  const done = Math.round(read * SONGS)
  return (
    <Stack gap="medium">
      {/* With no value, it says work is going on, its end not known. */}
      <Progress value={loading ? undefined : read}
        variant={ring ? 'ring' : 'bar'}
        label={loading ? 'Reading' : `${done} of ${SONGS} songs read`} />
      {loading ? (
        <Skeleton shape="row" count={3} />
      ) : done === 0 ? (
        <Empty icon="music" title="Nothing read yet"
          text="Songs show here once they are read." />
      ) : (
        <Text>{`${done} songs ready to show.`}</Text>
      )}
      <Callout tone={tone} title="Two songs could not be read"
        text="Their files were not on the server."
        buttonTitle="Try them again" onPress={onRetry} />
    </Stack>
  )
}
// #endregion
