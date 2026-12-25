// Where a song's audio is. Each answer is an address on the person's own
// Jellyfin with the token in a header: Songstress's server fetches it, and
// neither the address nor the token is handed to an app.

import {
  ProviderFailure,
  queryString,
  songstress,
  type AudioContainer,
  type DownloadAvailability,
  type DownloadLocation,
  type StreamLocation,
  type TrackQuery,
} from 'songstress/server'
import { audioStream, containerOf, type Item } from './items'
import { findSong, openItem } from './library'
import { askText, authorization, openSession } from './session'

/** What Jellyfin makes of a file on the way out. */
interface Made {
  container: AudioContainer
  codec: string
  bitRate?: number
}

const FLAC: Made = { container: 'flac', codec: 'flac' }
/** Jellyfin gives a channel 128 kbps at the most: more than this no song in stereo gets, whatever is asked for. */
const MP3: Made = { container: 'mp3', codec: 'mp3', bitRate: 256_000 }

/** By the manifest's quality ids. */
const QUALITIES: Readonly<Record<string, Made>> = {
  'aac-256': { container: 'm4a', codec: 'aac', bitRate: 256_000 },
  'mp3-256': MP3,
  'opus-160': { container: 'opus', codec: 'opus', bitRate: 160_000 },
}

const LOSSLESS = /^(?:pcm|dsd)_|^(?:alac|ape|flac|tak|tta|wavpack|wmalossless)$/

/** An original Songstress has no player for (WMA, AIFF, APE) is made into one it has: FLAC when nothing would be lost
 * by it, MP3 when the file was lossy already. */
const nearest = (item: Item): Made => (LOSSLESS.test(audioStream(item)?.Codec?.toLowerCase() ?? '') ? FLAC : MP3)

const asked = ({ codec, bitRate }: Made) => ({ audioCodec: codec, audioBitRate: bitRate })

async function at(path: string, container: AudioContainer): Promise<StreamLocation> {
  const { base, token } = await openSession()
  return { url: `${base}${path}`, headers: { Authorization: authorization(token) }, container }
}

/** The song as its file is, to play it once. */
export async function stream(id: string): Promise<StreamLocation | null> {
  const item = await openItem(id)
  if (item?.Type !== 'Audio') return null
  const container = containerOf(item)
  if (container) return at(`/Audio/${item.Id}/stream?static=true`, container)
  const made = nearest(item)
  return at(`/Audio/${item.Id}/stream.${made.container}?${queryString(asked(made))}`, made.container)
}

export async function available(song: TrackQuery): Promise<DownloadAvailability> {
  const found = await findSong(song, 80)
  return found?.Id ? { available: true, id: found.Id } : { available: false }
}

/** Seconds of a song in one piece. */
const PIECE_S = 10

/** A song as Jellyfin makes it, to keep: in pieces, which Songstress joins into a file of its own. Asked for whole, it is
 * sent while it is still being made, under a header from before its length was known, and the library would show none. */
async function inPieces(item: Item, made: Made): Promise<DownloadLocation> {
  const { base, token } = await openSession()
  const folder = `/Audio/${item.Id}/`
  // Jellyfin names what it makes after this: the pieces of one quality never answer for another's.
  const playSessionId = (await songstress.net.sha256(`${item.Id} ${Date.now()} ${Math.random()}`)).slice(0, 32)
  const list = await askText(`${folder}main.m3u8`, {
    userId: undefined,
    ...asked(made),
    mediaSourceId: item.Id,
    playSessionId,
    segmentContainer: 'mp4',
    segmentLength: PIECE_S,
  })
  const opening = /^#EXT-X-MAP:URI="([^"]+)"/m.exec(list)?.[1]
  const pieces = list.split(/\r?\n/).filter((line) => line && !line.startsWith('#'))
  if (!opening || !pieces.length) throw new ProviderFailure('unavailable', { message: 'Jellyfin did not say where the song is' })
  const url = (piece: string) => `${base}${folder}${piece}`
  return { kind: 'segments', initUrl: url(opening), urls: pieces.map(url), headers: { Authorization: authorization(token) }, container: made.container }
}

/** The song to keep: its own file first, or as Jellyfin makes it. */
export async function locate({ id, quality }: { id: string; quality: string }): Promise<{ location: DownloadLocation } | null> {
  const item = await openItem(id)
  if (item?.Type !== 'Audio') return null
  // What this user may take away is the Jellyfin admin's to say, and a stream kept is a copy taken too.
  if (item.CanDownload === false) throw new ProviderFailure('unavailable', { message: 'Jellyfin does not let this user download' })
  const container = containerOf(item)
  if (quality === 'original' && container) return { location: { kind: 'file', ...(await at(`/Items/${item.Id}/Download`, container)) } }
  const made = quality === 'original' ? nearest(item) : QUALITIES[quality]
  return made ? { location: await inPieces(item, made) } : null
}
