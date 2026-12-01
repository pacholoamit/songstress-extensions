import { component, host, own } from '../runtime/element'
import type {
  BadgeProps,
  CalloutProps,
  CoverProps,
  EmptyProps,
  GlyphProps,
  ImageProps,
  ProgressProps,
  ProseTextProps,
  SkeletonProps,
  SpriteProps,
  TextProps,
} from './types'

// The components of what a tree shows: each emits one node (design 2.1).

/** The text among children: strings and numbers, joined; nothing else. */
function wordsOf(children: unknown): string {
  if (Array.isArray(children)) return children.map(wordsOf).join('')
  return typeof children === 'string' || typeof children === 'number' ? String(children) : ''
}

/** A banner's or an empty state's button, when it has both its parts. */
const buttonOf = (props: CalloutProps | EmptyProps) => (props.buttonTitle && props.onPress ? { title: props.buttonTitle, action: props.onPress } : undefined)

/** The words a component's children say, or its `text`. */
const said = (props: { text?: string; children?: unknown }): string => (props.children === undefined ? (props.text ?? '') : wordsOf(props.children))

/**
 * Words, in one of six styles: a `text` node. Its words are its children,
 * or `text`.
 * @example
 * ```tsx
 * import { Text } from 'songstress/ui'
 *
 * const title = <Text style="title">Played lately</Text>
 * const note = <Text tone="muted" lines={2}>{`${12} songs, the last one an hour ago`}</Text>
 * ```
 */
export const Text = component<TextProps>((props) => host('text', { ...own(props, 'text'), text: said(props) }))

/**
 * Prose: paragraphs, lists and emphasis in the manifest's prose format, a
 * `prose` node. Its blocks are `blocks`, or its children's text a block a
 * line, as the format has it: a paragraph, a heading or a list item is one
 * line, and a blank line is nothing.
 * @example
 * ```tsx
 * import { ProseText } from 'songstress/ui'
 *
 * const about = <ProseText blocks={['Counts each song you play to the end.', 'Nothing leaves your server.']} />
 * ```
 */
export const ProseText = component<ProseTextProps>((props) => {
  const blocks = props.blocks ?? wordsOf(props.children).split('\n').map((block) => block.trim()).filter(Boolean)
  return host('prose', { ...own(props, 'blocks'), blocks })
})

/**
 * An icon, by name, from Songstress's icon set: an `icon` node.
 * @example
 * ```tsx
 * import { Glyph } from 'songstress/ui'
 *
 * const mark = <Glyph name="headphones" tone="accent" size="small" />
 * ```
 */
export const Glyph = component<GlyphProps>((props) => host('icon', own(props)))

/**
 * A picture: an `image` node, a cover of the library, an address the app
 * fetches through the server, or one of the package's own images.
 * @example
 * ```tsx
 * import { Image } from 'songstress/ui'
 *
 * // An image the package carries, by its path in the package.
 * const header = <Image source={{ asset: 'images/header.png' }} description="The radio's logo" shape="wide" />
 * ```
 */
export const Image = component<ImageProps>((props) => host('image', own(props)))

/**
 * One row of an image of frames, played: a `sprite` node.
 * @example
 * ```tsx
 * import { Sprite } from 'songstress/ui'
 *
 * // Eight frames of 32 points in a row of the package's own image, twelve a second.
 * const bars = <Sprite source={{ asset: 'images/bars.png' }} frameWidth={32} frameHeight={32} frames={8} rate={12} loop description="Bars that move" />
 * ```
 */
export const Sprite = component<SpriteProps>((props) => host('sprite', own(props)))

/**
 * The cover of something in the library: a `cover` node.
 * @example
 * ```tsx
 * import { Cover } from 'songstress/ui'
 *
 * const art = <Cover of="album" id="al-1" size="large" description="Kind of Blue" />
 * ```
 */
export const Cover = component<CoverProps>((props) => host('cover', own(props)))

/**
 * A short word in a pill: a `badge` node. Its words are its children, or
 * `text`.
 * @example
 * ```tsx
 * import { Badge } from 'songstress/ui'
 *
 * const fresh = <Badge tone="success">New</Badge>
 * ```
 */
export const Badge = component<BadgeProps>((props) => host('badge', { ...own(props, 'text'), text: said(props) }))

/**
 * How far something has got, as a bar or a ring: a `progress` node.
 * @example
 * ```tsx
 * import { Progress } from 'songstress/ui'
 *
 * const imported = <Progress value={0.4} label="40 of 100 songs" />
 * const going = <Progress variant="ring" label="Looking" />
 * ```
 */
export const Progress = component<ProgressProps>((props) => host('progress', own(props)))

/**
 * A banner: a notice across the top of a block, in a tone, with one
 * button at most: a `banner` node. Its button is `buttonTitle` and
 * `onPress`.
 * @example
 * ```tsx
 * import { Callout } from 'songstress/ui'
 *
 * const down = <Callout tone="warning" title="The lyrics service is down" text="Lyrics come back when it does." buttonTitle="Try again" onPress={{ type: 'refresh' }} />
 * ```
 */
export const Callout = component<CalloutProps>((props) => host('banner', { ...own(props, 'buttonTitle', 'onPress'), button: buttonOf(props) }))

/**
 * The app's "nothing here": an `empty` node. Its button is `buttonTitle`
 * and `onPress`.
 * @example
 * ```tsx
 * import { Empty } from 'songstress/ui'
 *
 * const none = <Empty title="Nothing played yet" text="Play a song to the end, and it shows here." icon="music" />
 * ```
 */
export const Empty = component<EmptyProps>((props) => host('empty', { ...own(props, 'buttonTitle', 'onPress'), button: buttonOf(props) }))

/**
 * The app's placeholder while something loads: a `skeleton` node.
 * @example
 * ```tsx
 * import { Skeleton } from 'songstress/ui'
 *
 * const loading = <Skeleton shape="row" count={3} />
 * ```
 */
export const Skeleton = component<SkeletonProps>((props) => host('skeleton', own(props)))
