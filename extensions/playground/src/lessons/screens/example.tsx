// #region example
import type { Action } from 'songstress'
import { Button } from 'songstress/ui'

export type Kind = 'list' | 'grid' | 'tree' | 'detail'

// Opens the practice page as one kind of screen: its renderer reads the
// kind from its params (the Server tab).
export function Example({ kind }: { kind: Kind }) {
  const open: Action = {
    type: 'navigate',
    to: { page: 'screen', params: { lesson: 'screens', kind } },
  }
  return <Button title="Open it" icon="list" onPress={open} />
}
// #endregion
