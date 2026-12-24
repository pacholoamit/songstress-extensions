// #region example
import { songstress } from 'songstress/client'
import {
  Empty, List, ListItem, Skeleton, useEffect, useStored,
} from 'songstress/ui'

// What the server's hooks kept for you (the Server tab).
export interface Heard {
  at: string
  line: string
}

export function Example() {
  // Ask the server to listen for you for the next 30 minutes.
  useEffect(() => {
    songstress.commands.execute('server-hooks-arm')
  }, [])
  const [heard, , loading] = useStored<Heard[]>('lesson/server-hooks', [])
  if (loading) return <Skeleton shape="row" count={2} />
  if (heard.length === 0) {
    return <Empty icon="server" title="Nothing heard yet"
      text="Heart a song or give one stars, in any app of yours." />
  }
  return (
    <List title="Heard on the server">
      {heard.map((event, index) => (
        <ListItem key={String(index)} id={String(index)} title={event.line}
          subtitle={`${event.at.slice(11, 19)} UTC`} />
      ))}
    </List>
  )
}
// #endregion
