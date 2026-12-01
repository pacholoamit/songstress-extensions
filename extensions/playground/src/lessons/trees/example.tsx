// #region example
import type { Action } from 'songstress'
import { Badge, Glyph, Tree, TreeItem, useState } from 'songstress/ui'

export const LATER = ['Blue hour', 'Night swim']
type Opened = { id: string; open: boolean }

export function Example({ onAsked, onPress }: {
  onAsked?: (id: string) => Action | void
  onPress?: (title: string) => Action | void
}) {
  const [open, setOpen] = useState<Record<string, boolean>>({ music: true })
  const [later, setLater] = useState<string[] | undefined>(undefined)
  const expand = ({ id, open: now }: Opened) => {
    setOpen({ ...open, [id]: now })
    if (id !== 'shared' || !now || later) return undefined
    // Its nodes are asked for only as it opens, and come a moment later.
    setTimeout(() => setLater(LATER), 600)
    return onAsked?.(id)
  }
  const leaf = (title: string) => (
    <TreeItem key={title} id={title} title={title}
      leading={<Glyph name="music" />} onPress={() => onPress?.(title)} />
  )
  // Nothing under it until it opens, so the app draws it as one to open.
  const shared = !open.shared ? undefined : later ? later.map(leaf) : (
    <TreeItem id="loading" title="Loading" icon="clock" disabled />
  )
  return (
    <Tree onExpand={expand}>
      <TreeItem id="music" title="Music" icon="folder" open={open.music}>
        <TreeItem id="albums" title="Albums" icon="album" open={!!open.albums}
          badge={<Badge>2</Badge>}>
          {leaf('First light')}
          <TreeItem id="soon" title="Not out yet" disabled />
        </TreeItem>
      </TreeItem>
      <TreeItem id="shared" title="Shared with you" icon="people"
        expandable={!later} open={!!open.shared}>
        {shared}
      </TreeItem>
    </Tree>
  )
}
// #endregion
