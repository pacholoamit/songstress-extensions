import type { SettingValue } from 'songstress/server'
import { createMockHost, type MockHost, type MockHostOptions } from 'songstress/testing'
import { afterEach, describe, expect, it, vi } from 'vitest'
import manifest from './songstress.json' with { type: 'json' }
import { API_KEY, BASE, id, PASSWORD, StandIn, USER } from './standin'

// Against the SDK's mock host, given the manifest, and a stand-in Jellyfin
// (standin.ts) with a real one's shapes and manners.

const SIGNED_IN = { address: BASE, username: 'listener', password: PASSWORD }
let host: MockHost

async function start(settings: Record<string, SettingValue | undefined> = SIGNED_IN, jellyfin = new StandIn(), more: Partial<MockHostOptions> = {}) {
  host = createMockHost({ manifest, settings, fetch: (url, request) => jellyfin.answer(url, request), ...more })
  vi.resetModules()
  await import('./src/server')
  return jellyfin
}

afterEach(() => host.remove())

const search = async (text: string, more: object = {}) => host.provider('search', 'jellyfin').search({ text, types: ['track', 'album', 'artist', 'playlist'], limit: 20, offset: 0, ...more }, {})
const lookup = () => host.provider('lookup', 'jellyfin')
const titles = (tracks: { title: string }[] | undefined) => tracks?.map((track) => track.title)
const locate = (song: number, quality: string) => host.provider('download', 'jellyfin').locate({ id: id(song), quality }, {})
const notice = async () => (await host.run('test-connection'))?.action as { title: string; message: string; tone: string }

describe('signing in', () => {
  it('signs in once for calls made together, and keeps the token sealed', async () => {
    const jellyfin = await start()
    await Promise.all([search('low'), search('tide'), lookup().album!(id(0xb1), {})])
    expect(jellyfin.signIns).toBe(1)
    const kept = host.calls.filter((call) => call.member === 'secrets.set')
    expect(kept).toHaveLength(1)
    expect(kept[0]!.args[1]).toContain('token-1')
    expect(kept[0]!.args[1]).not.toContain(PASSWORD)
  })

  it('signs in again, once, when its token was ended', async () => {
    const jellyfin = await start()
    await search('low')
    jellyfin.tokens.clear()
    expect(titles((await search('low')).tracks)).toEqual(['Low Tide'])
    expect(jellyfin.signIns).toBe(2)
  })

  it('takes the token another run was given since, before asking for one more', async () => {
    const jellyfin = await start()
    await search('low')
    const kept = JSON.parse(String(host.calls.find((call) => call.member === 'secrets.set')!.args[1])) as { device: string }
    jellyfin.tokens.set(kept.device, 'token-of-another-run')
    const secrets = { 'secrets.get': () => JSON.stringify({ ...kept, token: 'token-of-another-run' }) }
    host.remove()
    await start(SIGNED_IN, jellyfin, { answers: secrets })
    await search('low')
    expect(jellyfin.signIns).toBe(1)
  })

  it('says a wrong password is one, and never what it was', async () => {
    await start({ ...SIGNED_IN, password: 'battery staple' })
    const failure = (await search('low').catch((error: unknown) => error)) as Error & { code: string }
    expect(failure).toMatchObject({ name: 'ProviderFailure', code: 'sign-in-required' })
    expect(failure.message).not.toContain('battery')
  })

  it('reads as the user named with an API key', async () => {
    await start({ address: BASE, apiKey: API_KEY, username: 'Listener' })
    await search('low')
    expect(host.requests.at(-1)!.url).toContain(`userId=${USER}`)
    host.remove()
    await start({ address: BASE, apiKey: 'wrong', username: 'listener' })
    await expect(search('low')).rejects.toMatchObject({ code: 'sign-in-required' })
  })

  it("asks whose music to share, and never picks somebody's for the admin", async () => {
    await start({ address: BASE, apiKey: API_KEY })
    await expect(search('low')).rejects.toMatchObject({ code: 'not-configured', message: expect.stringContaining('whose music') })
    expect(host.requests).toEqual([])
    for (const username of ['nobody', 'gone']) {
      host.remove()
      await start({ address: BASE, apiKey: API_KEY, username })
      await expect(search('low'), username).rejects.toMatchObject({ code: 'not-configured', message: expect.stringContaining('no such user') })
    }
  })

  it('takes an address as people write one', async () => {
    for (const address of ['192.168.7.31:8096', ' http://192.168.7.31:8096/ ', 'http://192.168.7.31:8096/web/#/home', 'http://192.168.7.31:8096/web/index.html']) {
      await start({ ...SIGNED_IN, address })
      expect(titles((await search('low')).tracks), address).toEqual(['Low Tide'])
      host.remove()
    }
    await start({ ...SIGNED_IN, address: 'my jellyfin' })
    await expect(search('low')).rejects.toMatchObject({ code: 'not-configured' })
  })

  it('asks a public name over https and one at home over http, when neither was said', async () => {
    const asked = {
      'music.example.com': 'https://music.example.com', 'music.example.com/jellyfin/web/': 'https://music.example.com/jellyfin',
      'http://music.example.com': 'http://music.example.com', nas: 'http://nas', 'nas.local': 'http://nas.local', 'music.lan:8096': 'http://music.lan:8096', '10.0.0.7': 'http://10.0.0.7',
    }
    for (const [address, base] of Object.entries(asked)) {
      const jellyfin = Object.assign(new StandIn(), { base })
      await start({ ...SIGNED_IN, address }, jellyfin)
      expect(titles((await search('low')).tracks), address).toEqual(['Low Tide'])
      host.remove()
    }
  })
})

describe('a public address', () => {
  const at = (base: string) => start({ ...SIGNED_IN, address: base }, Object.assign(new StandIn(), { base }), { granted: ['network', 'providers', 'secrets'], hosts: ['music.example.com'] })

  it('is played and downloaded from over https', async () => {
    await at('https://music.example.com')
    expect(await host.provider('play', 'jellyfin').resolve({ id: id(1), title: 'Low Tide', artists: [] }, {})).toMatchObject({ url: `https://music.example.com/Audio/${id(1)}/stream?static=true` })
    expect(await locate(1, 'original')).toMatchObject({ location: { url: `https://music.example.com/Items/${id(1)}/Download` } })
  })

  it('without https is refused before any password is sent', async () => {
    const jellyfin = await at('http://music.example.com')
    await expect(search('low')).rejects.toMatchObject({ code: 'not-configured', message: expect.stringContaining('https') })
    expect(await notice()).toMatchObject({ title: 'Finish the setup', message: expect.stringContaining('https') })
    expect(jellyfin.signIns).toBe(0)
    expect(host.requests).toEqual([])
  })
})

describe('where Jellyfin is', () => {
  const thrown = (code: string, message: string) => () => {
    throw Object.assign(new Error(message), { code })
  }
  const answered = (status: number, body = '') => () => ({ status, body, headers: { 'retry-after': '30' } })
  const TROUBLES: Readonly<Record<string, StandIn['trouble']>> = {
    off: thrown('failed', `connect to ${BASE} refused`), 'not allowed': thrown('permission-denied', `${BASE} is not granted`), slow: thrown('limit-exceeded', `${BASE}: no answer in time`),
    starting: answered(503), busy: answered(429), 'closed to us': answered(403), 'an odd request': answered(400), 'another server': answered(404, '<html>'), 'no JSON': answered(200, '<html>'),
  }
  const said = (result: PromiseSettledResult<unknown>) => (result.status === 'rejected' ? `${String(result.reason)} ${JSON.stringify(result.reason)}` : JSON.stringify(result.value))

  /** Everything the extension says to anyone while all of it is asked for: answers, failures and its log. */
  async function everyWord(): Promise<string> {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {})
    const song = { title: 'Low Tide', artist: 'The Test Tones', durationS: 9 }
    const results = await Promise.allSettled([
      search('low tide'), lookup().track!(id(1), {}), lookup().album!(id(0xb1), {}), lookup().artist!(id(0xa1), {}), lookup().playlist!(id(0xc1), {}),
      host.provider('play', 'jellyfin').resolve({ id: id(1), title: 'Low Tide', artists: [] }, {}), host.provider('download', 'jellyfin').check(song, {}), locate(1, 'original'),
      host.provider('lyrics', 'jellyfin').find(song, {}), notice(), host.render('panel', 'new'), host.render('page', 'album', { params: { id: id(0xb1) } }),
    ])
    const words = [...results.map(said), ...log.mock.calls.flat().map(String)].join('\n')
    log.mockRestore()
    return words
  }

  it('is in no word it says, whatever is wrong, and neither is a secret', async () => {
    for (const [what, trouble] of Object.entries(TROUBLES)) {
      for (const signedIn of [false, true]) {
        const jellyfin = new StandIn()
        jellyfin.trouble = (path) => (signedIn && (path === '/Users/AuthenticateByName' || path.startsWith('/System')) ? null : trouble(path))
        await start(SIGNED_IN, jellyfin)
        const words = await everyWord()
        expect(words, what).toMatch(/Failure|danger/)
        expect(words, `${what}${signedIn ? ', signed in' : ''}`).not.toMatch(/192\.168\.7|attic-nas|correct horse|token-\d/)
        host.remove()
      }
    }
  }, 30_000)

  it('is told by the test to nobody, when all is well either', async () => {
    await start()
    expect(JSON.stringify(await notice())).not.toMatch(/192\.168\.7|attic-nas/)
  })
})

describe('search', () => {
  it('finds each kind asked for, and no music video or playlist of films', async () => {
    await start()
    const found = await search('tide')
    expect(found.tracks).toEqual([
      expect.objectContaining({
        id: id(1), title: 'Low Tide', artists: ['The Test Tones'], artistId: id(0xa1), album: 'First Light', albumId: id(0xb1), durationS: 9, trackNumber: 1, releaseDate: '2024-03-01',
        coverUrl: `${BASE}/Items/${id(0xb1)}/Images/Primary?maxWidth=1000&quality=90&tag=213af775`,
        ids: { musicbrainz: 'b3b1c2d4-0000-4000-8000-000000000001' },
        audio: { codec: 'flac', bitDepth: 16, sampleRateHz: 44_100, bitrateKbps: 104 },
      }),
    ])
    expect((await search('evening')).playlists?.map((one) => one.title)).toEqual(['Evening tones'])
    expect(await search('low', { types: ['artist'] })).toMatchObject({ tracks: [], albums: [], playlists: [] })
  })

  it('finds a song by its title and its artist together, and by its artist alone', async () => {
    await start()
    expect(titles((await search('low tide the test tones')).tracks)).toEqual(['Low Tide'])
    expect(titles((await search('파도 유미')).tracks)).toEqual(['파도 소리'])
    const byArtist = await search('the test tones')
    expect(titles(byArtist.tracks)).toContain('Low Tide')
    expect(byArtist.albums?.map((one) => one.title)).toEqual(['First Light'])
    expect(await search('nothing by anyone')).toEqual({ tracks: [], albums: [], artists: [], playlists: [] })
  })

  it('never turns to the artist past the last page of a title', async () => {
    const jellyfin = await start()
    jellyfin.items.push({ Id: id(0xa9), Name: 'Low Tide', Type: 'MusicArtist' }, { Id: id(9), Name: 'Other', Type: 'Audio', ArtistItems: [{ Id: id(0xa9) }] })
    expect((await search('low tide', { offset: 20 })).tracks).toEqual([])
  })

  it('reads a file without tags for what it has', async () => {
    await start()
    const [track] = (await search('untagged')).tracks!
    expect(track).toMatchObject({ title: 'untagged tone', artists: [] })
    expect(track).toMatchObject({ album: undefined, durationS: undefined, releaseDate: undefined, coverUrl: undefined, audio: undefined })
  })
})

describe('by id', () => {
  it('opens a song, an album, an artist and a playlist in its own order', async () => {
    await start()
    expect(await lookup().track!(id(2), {})).toMatchObject({ title: '파도 소리', releaseDate: '2026' })
    expect(titles((await lookup().album!(id(0xb1), {}))?.tracks)).toContain('Low Tide')
    expect(await lookup().artist!(id(0xa1), {})).toMatchObject({ name: 'The Test Tones', biography: 'Sines, mostly.', albums: [{ title: 'First Light' }] })
    const playlist = await lookup().playlist!(id(0xc1), {})
    expect(playlist).toMatchObject({ title: 'Evening tones', trackCount: 3 })
    expect(titles(playlist?.tracks)).toEqual(['untagged tone', 'Low Tide', '파도 소리'])
  })

  it('answers nothing for an id that is none, is unknown, or is of another kind', async () => {
    await start()
    expect(await lookup().track!('../Users', {})).toBeNull()
    expect(await lookup().track!(id(0xff), {})).toBeNull()
    expect(await lookup().track!(id(4), {})).toBeNull()
    expect(await lookup().album!(id(1), {})).toBeNull()
    expect(host.requests.some((request) => request.url.includes('..'))).toBe(false)
  })

  it('reads ten thousand songs a page at a time, as far as Songstress keeps them', async () => {
    const jellyfin = await start()
    jellyfin.playlist = Array.from({ length: 10_000 }, (_, n) => ({ Id: id(n + 0x1000), Name: `Tone ${n}`, Type: 'Audio' }))
    const playlist = await lookup().playlist!(id(0xc1), {})
    expect(playlist?.tracks).toHaveLength(5000)
    expect(playlist?.tracks.at(-1)).toMatchObject({ title: 'Tone 4999', trackNumber: 5000 })
  })
})

describe('audio', () => {
  it('plays the file as it is, its token in a header alone', async () => {
    await start()
    const found = await host.provider('play', 'jellyfin').resolve({ id: id(1), title: 'Low Tide', artists: [] }, {})
    expect(found).toMatchObject({ url: `${BASE}/Audio/${id(1)}/stream?static=true`, container: 'flac' })
    expect(found?.headers?.Authorization).toContain('Token="token-1"')
    expect(await host.provider('play', 'jellyfin').resolve({ id: id(4), title: 'A video', artists: [] }, {})).toBeNull()
  })

  it('makes a file Songstress has no player for into one it has', async () => {
    await start()
    const play = async (song: number) => host.provider('play', 'jellyfin').resolve({ id: id(song), title: '', artists: [] }, {})
    expect(await play(5)).toMatchObject({ url: `${BASE}/Audio/${id(5)}/stream.mp3?audioCodec=mp3&audioBitRate=256000`, container: 'mp3' })
    expect(await play(6)).toMatchObject({ url: `${BASE}/Audio/${id(6)}/stream.flac?audioCodec=flac`, container: 'flac' })
    expect(await play(7)).toMatchObject({ container: 'opus' })
    expect(await play(2)).toMatchObject({ container: 'm4a' })
  })

  it('finds the song to download, and no namesake', async () => {
    await start()
    const { check } = host.provider('download', 'jellyfin')
    expect(await check({ title: 'Low Tide', artist: 'The Test Tones', durationS: 9 }, {})).toEqual({ available: true, id: id(1) })
    expect(await check({ title: 'Low Tide', artist: 'Someone Else', durationS: 9 }, {})).toEqual({ available: false })
  })

  it('hands out the original as its file', async () => {
    await start()
    expect(await locate(1, 'original')).toMatchObject({ location: { kind: 'file', url: `${BASE}/Items/${id(1)}/Download`, container: 'flac' } })
    expect(await locate(0xff, 'original')).toBeNull()
  })

  // Sent whole, a song comes while it is still being made, under a header that says no length, and the library showed 0:00.
  it('hands out what Jellyfin makes of a song in pieces, each quality its own', async () => {
    const jellyfin = new StandIn()
    jellyfin.items = jellyfin.items.map((item) => ({ ...item, CanDownload: true }))
    await start(SIGNED_IN, jellyfin)
    expect(manifest.contributes.providers.download[0]!.qualities.map((quality) => quality.id)).toEqual(['original', 'aac-256', 'mp3-256', 'opus-160'])
    const made = [
      [1, 'aac-256', 'm4a', 'aac', '256000'], [1, 'mp3-256', 'mp3', 'mp3', '256000'], [1, 'opus-160', 'opus', 'opus', '160000'],
      // An AIFF and a WMA: no player of Songstress's has their originals.
      [6, 'original', 'flac', 'flac', null], [5, 'original', 'mp3', 'mp3', '256000'],
    ] as const
    const sessions = new Set<string | null>()
    for (const [song, quality, container, codec, bitRate] of made) {
      const what = `${quality} of song ${song}`
      const location = (await locate(song, quality))?.location
      if (location?.kind !== 'segments') throw new Error(`${what}: ${location?.kind}`)
      expect(location, what).toMatchObject({ container, headers: { Authorization: expect.stringContaining('Token=') } })
      expect(location.urls.map((url) => url.split('?')[0]), what).toEqual([0, 1].map((n) => `${BASE}/Audio/${id(song)}/hls1/main/${n}.mp4`))
      const { href, searchParams } = new URL(location.initUrl!)
      expect(href, what).toMatch(`${BASE}/Audio/${id(song)}/hls1/main/-1.mp4?`)
      expect([searchParams.get('audioCodec'), searchParams.get('audioBitRate'), searchParams.has('userId')], what).toEqual([codec, bitRate, false])
      expect(JSON.stringify({ ...location, headers: null }), what).not.toContain('token-1')
      sessions.add(searchParams.get('playSessionId'))
    }
    expect(sessions.size).toBe(made.length)
  })

  it('says so when Jellyfin lists no pieces', async () => {
    const jellyfin = new StandIn()
    jellyfin.trouble = (path) => (path.endsWith('/main.m3u8') ? { status: 200, body: '#EXTM3U\n#EXT-X-ENDLIST\n' } : null)
    await start(SIGNED_IN, jellyfin)
    await expect(locate(1, 'aac-256')).rejects.toMatchObject({ code: 'unavailable', message: 'Jellyfin did not say where the song is' })
  })

  it("keeps to the Jellyfin admin's no", async () => {
    await start()
    await expect(locate(6, 'mp3-256')).rejects.toMatchObject({ code: 'unavailable', message: 'Jellyfin does not let this user download' })
  })
})

describe('lyrics', () => {
  const find = (title: string, durationS = 9) => host.provider('lyrics', 'jellyfin').find({ title, artist: 'The Test Tones', durationS }, {})

  it('are synced where Jellyfin has the times, plain where it has none', async () => {
    await start()
    expect(await find('Low Tide')).toEqual({
      status: 'found', synced: true, lines: [{ text: 'The tide goes out', startS: 1 }, { text: '', startS: 3.5 }, { text: 'and comes back in', startS: 5.25 }],
    })
    expect(await find('Opus Tone')).toMatchObject({ status: 'found', synced: false, lines: [{ text: 'A lamp on the harbour wall' }, { text: '' }] })
  })

  it('are none for a song without them, another version of it, or one it does not have', async () => {
    await start()
    for (const nothing of [find('Windows Tone'), find('Aiff Tone'), find('Low Tide', 240), find('High Tide')]) expect(await nothing).toEqual({ status: 'none' })
  })
})

describe('Home', () => {
  const shelf = async () => JSON.stringify(await host.render('panel', 'new'))

  it('shows the new albums, each opening a page of its songs', async () => {
    await start()
    expect(await shelf()).toContain('First Light')
    const page = JSON.stringify(await host.render('page', 'album', { params: { id: id(0xb1) } }))
    expect(page).toContain('1. Low Tide')
    expect(page).not.toContain('token-1')
    expect(JSON.stringify(await host.render('page', 'album', { params: { id: id(0xff) } }))).toContain('no longer on Jellyfin')
  })

  it('shows no shelf when Jellyfin is off, and a page that says so', async () => {
    const jellyfin = new StandIn()
    await start(SIGNED_IN, jellyfin)
    host.remove()
    await start({ ...SIGNED_IN, address: 'http://192.168.1.99' }, jellyfin)
    expect(await shelf()).not.toContain('First Light')
    expect(JSON.stringify(await host.render('page', 'album', { params: { id: id(0xb1) } }))).toContain("can't be reached")
  })
})

describe('testing the connection', () => {
  it('counts the songs when all is well', async () => {
    await start()
    expect(await notice()).toEqual({ type: 'notify', title: 'Connected', message: 'Jellyfin 12.4.0 has 6 songs to share.', tone: 'success' })
  })

  it('says what is wrong, each in its own words', async () => {
    const said = async (settings: Record<string, SettingValue>, change: Partial<StandIn> = {}) => {
      await start({ ...SIGNED_IN, ...settings }, Object.assign(new StandIn(), change))
      const { title, message, tone } = await notice()
      host.remove()
      expect(tone).toBe('danger')
      expect(message).not.toContain(String(settings.password ?? PASSWORD))
      return `${title}: ${message}`
    }
    expect(await said({ address: '' })).toMatch(/^Finish the setup: .*address/)
    expect(await said({ username: '' })).toMatch(/^Finish the setup: Say whose music to share/)
    expect(await said({ address: 'http://192.168.1.99' })).toMatch(/^Jellyfin did not answer: .*8096/)
    expect(await said({ address: 'http://localhost:8096' })).toMatch(/^Jellyfin did not answer: .*Songstress itself runs on/)
    expect(await said({}, { info: '<html>A router</html>' })).toMatch(/^That is not Jellyfin/)
    expect(await said({}, { info: { ProductName: 'Jellyfin Server', StartupWizardCompleted: false } })).toMatch(/^Jellyfin is not set up yet/)
    expect(await said({ password: 'battery staple' })).toMatch(/^Jellyfin refused the sign-in: .*password/)
    expect(await said({}, { items: [] })).toMatch(/^No songs yet/)
    expect(await said({}, { items: [], views: [] })).toMatch(/^No music library/)
    const refuse = () => {
      throw Object.assign(new Error('not granted'), { code: 'permission-denied' })
    }
    expect(await said({}, { trouble: refuse })).toMatch(/^Finish the setup: Songstress may not reach Jellyfin yet: allow/)
    expect(await said({}, { trouble: () => ({ status: 503 }) })).toMatch(/^Jellyfin is not ready: It answered 503/)
    expect(await said({}, { trouble: (path) => (path === '/Items' ? { status: 400 } : null) })).toBe('Jellyfin has a problem: Jellyfin answered 400.')
  })
})
