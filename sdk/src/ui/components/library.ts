import { component, host, own } from '../runtime/element'
import type { LibraryItemProps, PlayButtonProps } from './types'

// Songstress's own rows and cards, by library id, and its own Play button.

/**
 * A song of the library, drawn as Songstress draws it: a `song` node.
 * @example
 * ```tsx
 * import { List, SongItem } from 'songstress/ui'
 *
 * const songIds = ['s1', 's2']
 * const recent = <List title="Played lately">{songIds.map((id) => <SongItem key={id} id={id} />)}</List>
 * ```
 */
export const SongItem = component<LibraryItemProps>((props) => host('song', { ...own(props, 'id'), songId: props.id }))

/**
 * An album of the library: an `album` node.
 * @example
 * ```tsx
 * import { AlbumItem, Shelf } from 'songstress/ui'
 *
 * const albumIds = ['al-1', 'al-2']
 * const albums = <Shelf title="Albums">{albumIds.map((id) => <AlbumItem key={id} id={id} />)}</Shelf>
 * ```
 */
export const AlbumItem = component<LibraryItemProps>((props) => host('album', { ...own(props, 'id'), albumId: props.id }))

/**
 * An artist of the library: an `artist` node.
 * @example
 * ```tsx
 * import { ArtistItem, Shelf } from 'songstress/ui'
 *
 * const artists = (
 *   <Shelf title="Artists">
 *     <ArtistItem id="ar-1" />
 *     <ArtistItem id="ar-2" />
 *   </Shelf>
 * )
 * ```
 */
export const ArtistItem = component<LibraryItemProps>((props) => host('artist', { ...own(props, 'id'), artistId: props.id }))

/**
 * A playlist of the library: a `playlist` node, a card of a `Shelf` (a
 * `List` takes rows and songs alone).
 * @example
 * ```tsx
 * import { PlaylistItem, Shelf } from 'songstress/ui'
 *
 * const playlists = (
 *   <Shelf title="Your playlists">
 *     <PlaylistItem id="pl-1" />
 *   </Shelf>
 * )
 * ```
 */
export const PlaylistItem = component<LibraryItemProps>((props) => host('playlist', { ...own(props, 'id'), playlistId: props.id }))

/**
 * The app's own Play button, for songs, an album, an artist or a playlist:
 * a `play-button` node.
 * @example
 * ```tsx
 * import { PlayButton } from 'songstress/ui'
 *
 * const play = <PlayButton what={{ albumId: 'al-1' }} title="Play the album" />
 * ```
 */
export const PlayButton = component<PlayButtonProps>((props) => host('play-button', own(props)))
