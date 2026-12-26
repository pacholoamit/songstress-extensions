// A stand-in Jellyfin for the tests: its answers have the shapes a real
// 12.4.0 gave for a library of test tones (recorded 2026-12-23), and it signs
// in, refuses and ends tokens as that one did.

import type { NetRequest, NetResponse } from 'songstress/server'
import type { Item } from './src/items'

/** Not the address the settings give as an example: what the extension says is searched for this one. */
export const BASE = 'http://192.168.7.31:8096'
export const USER = '40de26171a3447a98d0411190e8ce573'
const ADMIN = '115d983a3f80468cadd21f7510918d6e'
export const PASSWORD = 'correct horse'
export const API_KEY = 'k'.repeat(32)

export const id = (n: number) => n.toString(16).padStart(32, '0')
const TONES = { Name: 'The Test Tones', Id: id(0xa1) }
const YUMI = { Name: '유미 조우', Id: id(0xa2) }

const audio = (container: string, Codec: string, more: object = {}) => [{ Container: container, MediaStreams: [{ Type: 'Lyric' }, { Type: 'Audio', Codec, BitRate: 104_253, SampleRate: 44_100, ...more }] }]

const lowTide: Item = {
  Id: id(1), Name: 'Low Tide', Type: 'Audio', MediaType: 'Audio', HasLyrics: true, CanDownload: true,
  PremiereDate: '2024-03-01T00:00:00.0000000Z', ProductionYear: 2024, RunTimeTicks: 90_000_000, IndexNumber: 1, ParentIndexNumber: 1,
  ProviderIds: { MusicBrainzRecording: 'b3b1c2d4-0000-4000-8000-000000000001' }, Artists: ['The Test Tones'], ArtistItems: [TONES],
  Album: 'First Light', AlbumId: id(0xb1), AlbumPrimaryImageTag: '213af775', AlbumArtist: 'The Test Tones', AlbumArtists: [TONES], ImageTags: {},
  MediaSources: audio('flac', 'flac', { BitDepth: 16 }),
}
const sea: Item = {
  Id: id(2), Name: '파도 소리', Type: 'Audio', MediaType: 'Audio', HasLyrics: false, CanDownload: true, PremiereDate: '2026-01-01T00:00:00.0000000Z', ProductionYear: 2026,
  RunTimeTicks: 90_000_000, IndexNumber: 1, Artists: ['유미 조우'], ArtistItems: [YUMI], Album: '밤바다', AlbumId: id(0xb2), AlbumArtist: '유미 조우', AlbumArtists: [YUMI],
  MediaSources: audio('mov,mp4,m4a,3gp,3g2,mj2', 'aac'),
}
/** A file without tags, as Jellyfin lists one: a name, a date that is none, and little else. */
const untagged: Item = { Id: id(3), Name: 'untagged tone', Type: 'Audio', PremiereDate: '0001-01-01T00:00:00.0000000Z', Artists: [], ArtistItems: [], AlbumArtists: [], ImageTags: {} }
const video: Item = { Id: id(4), Name: 'The Test Tones - Low Tide', Type: 'MusicVideo', Artists: [], RunTimeTicks: 50_000_000 }
const windows: Item = { ...lowTide, Id: id(5), Name: 'Windows Tone', HasLyrics: false, MediaSources: audio('asf', 'wmav2') }
const aiff: Item = { ...lowTide, Id: id(6), Name: 'Aiff Tone', HasLyrics: true, CanDownload: false, MediaSources: audio('aiff', 'pcm_s16be', { BitDepth: 16 }) }
const opus: Item = { ...lowTide, Id: id(7), Name: 'Opus Tone', MediaSources: audio('ogg', 'opus') }

const firstLight: Item = {
  Id: id(0xb1), Name: 'First Light', Type: 'MusicAlbum', MediaType: 'Unknown', ChildCount: 3, ProductionYear: 2024, Artists: ['The Test Tones'], ArtistItems: [TONES],
  AlbumArtist: 'The Test Tones', AlbumArtists: [TONES], ImageTags: { Primary: '213af775' },
}
const loose: Item = { Id: id(0xb3), Name: 'loose', Type: 'MusicAlbum', Artists: [], ArtistItems: [], AlbumArtists: [], ImageTags: {} }
const tones: Item = { Id: TONES.Id, Name: TONES.Name, Type: 'MusicArtist', Overview: 'Sines, mostly.', ProviderIds: { MusicBrainzArtist: 'aaaa' }, ImageTags: {} }
const evening: Item = { Id: id(0xc1), Name: 'Evening tones', Type: 'Playlist', MediaType: 'Audio', ChildCount: 3, ImageTags: { Primary: '7879' } }
const films: Item = { Id: id(0xc2), Name: 'Evening films', Type: 'Playlist', MediaType: 'Video', ImageTags: {} }

const ALL = [lowTide, sea, untagged, video, windows, aiff, opus, firstLight, loose, tones, evening, films]

type Query = Record<string, string>
const json = (body: unknown, status = 200): Partial<NetResponse> => ({ status, body: JSON.stringify(body), headers: { 'content-type': 'application/json' } })
const asked = (search: string): Query => Object.fromEntries(search.split('&').filter(Boolean).map((part) => part.split('=').map(decodeURIComponent) as [string, string]))

interface User {
  Name: string
  Id: string
  Policy: { IsAdministrator?: boolean; IsDisabled?: boolean }
}

const USERS: User[] = [
  { Name: 'listener', Id: USER, Policy: { IsAdministrator: false } },
  { Name: 'admin', Id: ADMIN, Policy: { IsAdministrator: true } },
  { Name: 'gone', Id: id(0xdd), Policy: { IsDisabled: true } },
]
const LYRICS: Readonly<Record<string, object>> = {
  [id(1)]: { Metadata: {}, Lyrics: [{ Text: 'The tide goes out', Start: 10_000_000, Cues: [] }, { Text: '', Start: 35_000_000 }, { Text: 'and comes back in', Start: 52_500_000 }] },
  [id(7)]: { Metadata: {}, Lyrics: [{ Text: 'A lamp on the harbour wall' }, { Text: '' }] },
}

const named = (list: Item['ArtistItems'], ids: string | undefined) => !ids || (list ?? []).some((one) => ids.split(',').includes(one.Id ?? ''))

/** Whether a list asked for this way holds the item. */
function fits(item: Item, query: Query): boolean {
  const kind = !query.includeItemTypes || query.includeItemTypes === item.Type
  const text = (item.Name ?? '').toLowerCase().includes((query.searchTerm ?? '').toLowerCase())
  const album = !query.parentId || item.AlbumId === query.parentId
  return kind && text && album && named(item.ArtistItems, query.artistIds) && named(item.AlbumArtists, query.albumArtistIds)
}

function page(found: Item[], query: Query): Partial<NetResponse> {
  const from = Number(query.startIndex ?? 0)
  return json({ Items: found.slice(from, query.limit === undefined ? undefined : from + Number(query.limit)), TotalRecordCount: found.length, StartIndex: from })
}

/** A song's pieces as Jellyfin lists them: names beside the list, each with what was asked. */
function playlistOf(query: Query): string {
  const asked = Object.entries(query).map(([key, value]) => `${key}=${value}`).join('&')
  const piece = (n: number, ticks: number) => `hls1/main/${n}.${query.segmentContainer}?${asked}&runtimeTicks=${Math.max(0, n) * 100_000_000}&actualSegmentLengthTicks=${ticks}`
  return [
    '#EXTM3U', '#EXT-X-PLAYLIST-TYPE:VOD', '#EXT-X-VERSION:7', `#EXT-X-TARGETDURATION:${query.segmentLength}`, '#EXT-X-MEDIA-SEQUENCE:0', `#EXT-X-MAP:URI="${piece(-1, 0)}"`,
    '#EXTINF:10.000000, nodesc', piece(0, 100_000_000), '#EXTINF:8.900000, nodesc', piece(1, 89_000_000), '#EXT-X-ENDLIST', '',
  ].join('\n')
}

export class StandIn {
  /** Where it is, and what it holds; a test changes them. */
  base = BASE
  items: Item[] = [...ALL]
  /** The songs of the playlist and of the album. */
  playlist: Item[] = [untagged, lowTide, video, sea]
  views = [{ CollectionType: 'music' }]
  /** Its users. An API key passes their rules: it is answered for one disabled since as before. */
  users = USERS
  info: unknown = { ServerName: 'attic-nas', Version: '12.4.0', ProductName: 'Jellyfin Server', StartupWizardCompleted: true }
  signIns = 0
  /** What is wrong with it: an answer in place of its own, or a throw; null where it answers as ever. */
  trouble: (path: string) => Partial<NetResponse> | null = () => null
  /** The token it takes now, by the device it was given to. */
  readonly tokens = new Map<string, string>()

  /** Its answer to a request, as `net.fetch` hands it over. */
  readonly answer = (url: string, request: NetRequest): Partial<NetResponse> => {
    if (!url.startsWith(this.base)) throw new Error(`no answer from ${url}`)
    const [path = '', search = ''] = url.slice(this.base.length).split('?')
    const wrong = this.trouble(path)
    if (wrong) return wrong
    if (path === '/System/Info/Public') return typeof this.info === 'string' ? { body: this.info } : json(this.info)
    const header = request.headers?.authorization ?? ''
    if (path === '/Users/AuthenticateByName') return this.signIn(header, request.body)
    return this.takes(header) ? this.read(path, asked(search)) : { status: 401 }
  }

  private takes(header: string): boolean {
    const token = /Token="([^"]*)"/.exec(header)?.[1] ?? ''
    return token === API_KEY || [...this.tokens.values()].includes(token)
  }

  private signIn(header: string, body = '{}'): Partial<NetResponse> {
    const { Username, Pw } = JSON.parse(body) as Query
    if (Username !== 'listener' || Pw !== PASSWORD) return { status: 401, body: 'Error processing request.' }
    const token = `token-${++this.signIns}`
    this.tokens.set(/DeviceId="([^"]*)"/.exec(header)?.[1] ?? '', token)
    return json({ AccessToken: token, User: { Id: USER, Name: 'listener' } })
  }

  /** What it lists, by path; the rest are an item, or its lyrics. */
  private readonly lists: Readonly<Record<string, (query: Query) => Partial<NetResponse>>> = {
    '/Users': () => json(this.users),
    '/UserViews': () => json({ Items: this.views }),
    '/Items': (query) => page(this.items.filter((item) => fits(item, query)), query),
    '/Artists': (query) => page(this.items.filter((item) => fits(item, { ...query, includeItemTypes: 'MusicArtist' })), query),
    [`/Playlists/${id(0xc1)}/Items`]: (query) => page(this.playlist, query),
  }

  private read(path: string, query: Query): Partial<NetResponse> {
    const pieces = /^\/Audio\/\w+\/main\.m3u8$/.test(path)
    if (pieces) return { body: playlistOf(query) }
    // An API key is nobody's: without a user, only the users themselves are read.
    if (path !== '/Users' && !query.userId) return { status: 400, body: 'Error processing request.' }
    const list = this.lists[path]
    if (list) return list(query)
    const song = /^\/Audio\/(\w+)\/Lyrics$/.exec(path)?.[1]
    const found = song ? LYRICS[song] : this.items.find((one) => path === `/Items/${one.Id}`)
    return found ? json(found) : json({ title: 'Not Found', status: 404 }, 404)
  }
}
