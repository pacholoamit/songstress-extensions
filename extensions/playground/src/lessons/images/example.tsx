// #region example
import type { ImageSource } from 'songstress'
import { Cover, Empty, Image, Stack } from 'songstress/ui'

export type Shape = 'square' | 'wide' | 'circle'

// Where a picture comes from: an https address, which the app fetches
// through your server; one the package carries, declared in
// contributes.assets; a file of the extension's own (storage.files).
export const SOURCES = {
  address: { url: 'https://songstress.app/og/extensions.jpg' },
  asset: { asset: 'src/lessons/images/glass.webp' },
  file: { file: 'playground/picture.webp' },
} satisfies Record<string, ImageSource>
export type Source = keyof typeof SOURCES

const NO_COVER = 'A cover is drawn by library id. Once Playground may ' +
  'follow what you play, the album playing shows here.'

const SAYS: Record<Source, string> = {
  address: 'The card of Songstress extensions',
  asset: 'Red glass panes rising from the dark',
  file: 'A picture of your own, once there is one',
}

export function Example({ source, shape, albumId }: {
  source: Source
  shape: Shape
  albumId?: string
}) {
  return (
    <Stack gap="medium">
      <Image source={SOURCES[source]} shape={shape}
        description={SAYS[source]} />
      {albumId ? (
        <Cover of="album" id={albumId} size="large"
          description="The cover of the album playing" />
      ) : (
        <Empty icon="album" title="No album to show" text={NO_COVER} />
      )}
    </Stack>
  )
}
// #endregion
