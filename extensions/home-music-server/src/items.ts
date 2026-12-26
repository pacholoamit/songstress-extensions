// Jellyfin's items, and Songstress's reading of them. Every field of an item
// may be missing: a file without tags has a name and nothing else. None says
// where it is on Jellyfin (`url`): that is the address of the owner's own
// network, which nobody but the admin is told. A picture's is, to Songstress
// alone: its apps get one of the server's own, the real one sealed inside.

import type { AudioContainer, AudioFacts, CatalogAlbum, CatalogArtist, CatalogPlaylist, CatalogTrack } from 'songstress/server'

interface Named {
  Name?: string | null
  Id?: string | null
}

interface MediaStream {
  Type?: string
  Codec?: string
  BitRate?: number
  BitDepth?: number
  SampleRate?: number
}

/** What Jellyfin lists: a song, an album, an artist, a playlist, or something that is none of them. */
export interface Item {
  Id?: string
  Name?: string | null
  Type?: string
  MediaType?: string
  Album?: string | null
  AlbumId?: string | null
  AlbumArtist?: string | null
  AlbumArtists?: Named[]
  Artists?: (string | null)[]
  ArtistItems?: Named[]
  RunTimeTicks?: number | null
  IndexNumber?: number | null
  ParentIndexNumber?: number | null
  PremiereDate?: string | null
  ProductionYear?: number | null
  ChildCount?: number | null
  Overview?: string | null
  HasLyrics?: boolean
  CanDownload?: boolean
  ProviderIds?: Record<string, string>
  ImageTags?: Record<string, string>
  AlbumPrimaryImageTag?: string | null
  MediaSources?: { Container?: string | null; MediaStreams?: MediaStream[] }[]
}

/** Jellyfin counts time in ticks of 100 nanoseconds. */
export const seconds = (ticks: number | null | undefined): number | undefined => (ticks ? ticks / 10_000_000 : undefined)

const text = (value: string | null | undefined): string | undefined => value?.trim() || undefined

/** The day it came out; a year alone when that is all its tags said, which Jellyfin writes as its 1 January. */
function released(item: Item): string | undefined {
  const day = item.PremiereDate?.slice(0, 10)
  if (day && !day.startsWith('0001') && !day.endsWith('-01-01')) return day
  const year = item.ProductionYear || (day?.startsWith('0001') ? 0 : Number(day?.slice(0, 4)))
  return year ? String(year) : undefined
}

/** Jellyfin shows an item's picture to anyone who has its address, so this one carries no token. */
function picture(base: string, id: string | null | undefined, tag: string | null | undefined): string | undefined {
  return id && tag ? `${base}/Items/${id}/Images/Primary?maxWidth=1000&quality=90&tag=${tag}` : undefined
}

const musicBrainz = (item: Item, name: string) => (item.ProviderIds?.[name] ? { musicbrainz: item.ProviderIds[name] } : undefined)

function artistsOf(item: Item): string[] {
  const named = (item.Artists ?? []).map(text).filter((name) => name !== undefined)
  const owner = text(item.AlbumArtist)
  return named.length > 0 || !owner ? named : [owner]
}

/** The song's own audio, among the lyrics and the pictures Jellyfin lists beside it. */
export function audioStream(item: Item): MediaStream | undefined {
  return item.MediaSources?.[0]?.MediaStreams?.find((stream) => stream.Type === 'Audio')
}

function audioFacts(item: Item): AudioFacts | undefined {
  const stream = audioStream(item)
  if (!stream?.Codec) return undefined
  return {
    codec: stream.Codec.toLowerCase(),
    bitDepth: stream.BitDepth || undefined,
    sampleRateHz: stream.SampleRate || undefined,
    bitrateKbps: stream.BitRate ? Math.round(stream.BitRate / 1000) : undefined,
  }
}

const CONTAINERS: Readonly<Record<string, AudioContainer>> = {
  flac: 'flac', mp3: 'mp3', wav: 'wav', ogg: 'ogg', oga: 'ogg', opus: 'opus', webm: 'webm', m4a: 'm4a', m4b: 'm4a', mp4: 'm4a',
}

/** The kind of file it is, when Songstress serves that kind; Jellyfin may name several (`mov,mp4,m4a`). */
export function containerOf(item: Item): AudioContainer | undefined {
  const known = (item.MediaSources?.[0]?.Container ?? '').toLowerCase().split(',').map((name) => CONTAINERS[name]).find((name) => name !== undefined)
  return known === 'ogg' && audioStream(item)?.Codec?.toLowerCase() === 'opus' ? 'opus' : known
}

/** A song; null for anything else, a music video among them. */
export function trackOf(base: string, item: Item): CatalogTrack | null {
  const title = text(item.Name)
  if (item.Type !== 'Audio' || !item.Id || !title) return null
  return {
    id: item.Id,
    title,
    artists: artistsOf(item),
    artistId: item.ArtistItems?.[0]?.Id ?? undefined,
    album: text(item.Album),
    albumId: item.AlbumId ?? undefined,
    albumArtist: text(item.AlbumArtist),
    durationS: seconds(item.RunTimeTicks),
    trackNumber: item.IndexNumber ?? undefined,
    discNumber: item.ParentIndexNumber ?? undefined,
    releaseDate: released(item),
    coverUrl: picture(base, item.Id, item.ImageTags?.Primary) ?? picture(base, item.AlbumId, item.AlbumPrimaryImageTag),
    ids: musicBrainz(item, 'MusicBrainzRecording'),
    audio: audioFacts(item),
  }
}

export function albumOf(base: string, item: Item): CatalogAlbum | null {
  const title = text(item.Name)
  if (item.Type !== 'MusicAlbum' || !item.Id || !title) return null
  const owner = text(item.AlbumArtist)
  return {
    id: item.Id,
    title,
    artists: owner ? [owner] : artistsOf(item),
    artistId: item.AlbumArtists?.[0]?.Id ?? undefined,
    releaseDate: released(item),
    trackCount: item.ChildCount ?? undefined,
    coverUrl: picture(base, item.Id, item.ImageTags?.Primary),
    ids: musicBrainz(item, 'MusicBrainzReleaseGroup'),
  }
}

export function artistOf(base: string, item: Item): CatalogArtist | null {
  const name = text(item.Name)
  if (item.Type !== 'MusicArtist' || !item.Id || !name) return null
  return { id: item.Id, name, imageUrl: picture(base, item.Id, item.ImageTags?.Primary), ids: musicBrainz(item, 'MusicBrainzArtist') }
}

/** A playlist of music: one of films is none. */
export function playlistOf(base: string, item: Item): CatalogPlaylist | null {
  const title = text(item.Name)
  if (item.Type !== 'Playlist' || item.MediaType === 'Video' || !item.Id || !title) return null
  return {
    id: item.Id,
    title,
    description: text(item.Overview),
    trackCount: item.ChildCount ?? undefined,
    coverUrl: picture(base, item.Id, item.ImageTags?.Primary),
  }
}
