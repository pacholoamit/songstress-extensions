// #region example
import { songstress, type Action } from 'songstress/client'
import { Button, Stack, Text, TextInput, useState } from 'songstress/ui'

// What the server's command answers (the Server tab).
export interface Scored {
  score: number
  kept: boolean
  folded: string[]
}

const ARTIST = 'Miles Davis'

export function Example({ onScored }: {
  onScored?: (scored: Scored) => Action | void
}) {
  const [wanted, setWanted] = useState('So What')
  const [offered, setOffered] = useState('So What (2009 Remaster)')
  const [scored, setScored] = useState<Scored | null>(null)
  const score = async () => {
    const answer = await songstress.commands.execute<Scored>(
      'helpers-score', { wanted, offered, artist: ARTIST })
    setScored(answer ?? null)
    return answer ? onScored?.(answer) : undefined
  }
  return (
    <Stack gap="small">
      <TextInput label="Wanted" value={wanted} onChange={setWanted} />
      <TextInput label="Offered" value={offered} onChange={setOffered} />
      <Text tone="muted">{`Both by ${ARTIST}`}</Text>
      <Button title="Score them" icon="chart" onPress={score} />
      {scored ? (
        <Stack gap="small">
          <Text>{`Score ${scored.score}: ${scored.kept
            ? 'bestMatch keeps it' : 'under 65, bestMatch keeps none'}`}</Text>
          <Text style="code">{scored.folded.join('\n')}</Text>
        </Stack>
      ) : null}
    </Stack>
  )
}
// #endregion
