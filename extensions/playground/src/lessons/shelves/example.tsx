// #region example
import type { Action } from 'songstress'
import { Empty, MediaCard, MenuOption, Shelf, useState } from 'songstress/ui'

// The picture the Images lesson declares in contributes.assets.
export const GLASS = { asset: 'src/lessons/images/glass.webp' }
export const MIXES = ['Night radio', 'Morning coffee', 'Rainy train',
  'Long drive', 'Kitchen dance', 'Slow Sunday', 'Late study', 'Road trip']
const MORE = ', with more words than a card has room for'

export function Example({ count, long, onOpen, onHide }: {
  count: number
  long: boolean
  onOpen?: (mix: string) => Action | void
  onHide?: (mix: string) => Action | void
}) {
  const [hidden, setHidden] = useState<readonly string[]>([])
  const shown = MIXES.slice(0, count).filter((mix) => !hidden.includes(mix))
  if (shown.length === 0) {
    return <Empty icon="radio" title="No mixes left" text="You hid them all." />
  }
  return (
    <Shelf title="Mixes for you">
      {shown.map((mix, at) => (
        <MediaCard key={mix} id={mix} image={GLASS}
          title={long ? `${mix}${MORE}` : mix}
          subtitle={`${12 + at * 3} songs`}
          onPress={() => onOpen?.(mix)}
          menu={<MenuOption title={`Hide ${mix}`} icon="close"
            onSelect={() => (setHidden([...hidden, mix]), onHide?.(mix))} />} />
      ))}
    </Shelf>
  )
}
// #endregion
