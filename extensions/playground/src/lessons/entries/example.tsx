// #region example
import type { Action, HostInfo } from 'songstress/client'
import { API_VERSION, songstress, UI_VERSION } from 'songstress/client'
import { Button, Table, useState } from 'songstress/ui'

const yes = (has: boolean | undefined) => (has ? 'Yes' : 'No')

// What this app says of itself, beside what this code was built for.
function rowsOf({ apiVersion, side, client }: HostInfo): string[][] {
  const can = client?.capabilities
  return [
    ['API of this host', apiVersion],
    ['API this code was built with', API_VERSION],
    ['Side', side],
    ['Platform', client?.platform ?? 'Not told'],
    ['Components it draws', `vocabulary ${client?.ui ?? '?'} of ${UI_VERSION}`],
    ['Runs client code', yes(can?.clientCode)],
    ['Draws a canvas', yes(can?.canvas)],
    ['Draws overlays', yes(can?.overlays)],
    ['Draws views inside the app', yes(can?.inAppViews)],
  ]
}

export function Example({ onInfo }: {
  onInfo?: (info: HostInfo) => Action | undefined
}) {
  const [info, setInfo] = useState<HostInfo | null>(null)
  const ask = async () => {
    const answer = await songstress.host.info()
    setInfo(answer)
    return onInfo?.(answer)
  }
  if (!info) return <Button title="Ask this app" icon="search" onPress={ask} />
  return (
    <Table
      columns={[{ id: 'what', title: 'What' }, { id: 'here', title: 'Here' }]}
      rows={rowsOf(info).map((cells, at) => ({ id: `row-${at + 1}`, cells }))}
    />
  )
}
// #endregion
