import { readFileSync } from 'node:fs'
import { afterEach, describe, expect, it } from 'vitest'
import type { PermissionName } from '../api/index'
import { songstress as client } from '../client'
import { createMockHost, type MockHost } from '../testing'

// What a renderer's context holds of what a member plays and of the page they opened, as the server's renderers
// and the apps' hand it: testdata/data/contexts.json, case by case.

interface ContextCase {
  surface: 'status' | 'overlay' | 'panel'
  location?: 'now-playing' | 'album' | 'artist' | 'playlist'
  permissions: PermissionName[]
  yes: PermissionName[]
  privately: boolean
  told: boolean
  idAlone?: boolean
}

const { cases } = JSON.parse(readFileSync(new URL('../../testdata/data/contexts.json', import.meta.url), 'utf8')) as { cases: ContextCase[] }

const SUBJECTS = {
  song: { id: 's1', title: 'So What', artist: 'Miles Davis' },
  album: { id: 'al1', name: 'Kind of Blue', artist: 'Miles Davis' },
  artist: { id: 'ar1', name: 'Miles Davis' },
  playlist: { id: 'p1', name: 'Late', public: true },
}

/** What a case's context is about: the song playing, or the page's album, artist or playlist. */
const subjectOf = (each: ContextCase): keyof typeof SUBJECTS => (each.location === undefined || each.location === 'now-playing' ? 'song' : each.location)

/** How much of `subject` a context holds: it whole (`told`), its id alone, or neither. */
function heldOf(seen: object, subject: string) {
  const parts = Object.keys((seen as Record<string, object | undefined>)[subject] ?? {})
  return { told: parts.length > 1, idAlone: parts.length === 1 && parts[0] === 'id' }
}

const DECLARED = {
  status: () => ({ status: [{ id: 'x', title: 'X', render: 'client' }] }),
  overlay: () => ({ overlays: [{ id: 'x', title: 'X', render: 'client', size: { width: 200, height: 120 } }] }),
  panel: (each: ContextCase) => ({ panels: [{ id: 'x', title: 'X', render: 'client', location: each.location }] }),
}

let host: MockHost | undefined
afterEach(() => {
  host?.remove()
  host = undefined
})

describe('what a renderer is told of what plays and of the page (testdata/data/contexts.json)', () => {
  it('holds every surface that draws for the song playing, and the pages a panel is about', () => {
    expect(new Set(cases.map((each) => `${each.surface} ${each.location ?? ''}`.trim()))).toEqual(new Set(['status', 'overlay', 'panel now-playing', 'panel album', 'panel artist', 'panel playlist']))
    expect(cases.some((each) => each.privately && each.told && subjectOf(each) === 'song')).toBe(false)
  })

  it.each(cases.map((each) => [JSON.stringify(each), each] as const))('%s', async (_name, each) => {
    const permissions = Object.fromEntries(each.permissions.map((name) => [name, 'A reason a person reads.']))
    host = createMockHost({
      side: 'client',
      manifest: { permissions, contributes: DECLARED[each.surface](each) },
      library: { yes: { member: each.yes }, privately: each.privately ? ['member'] : [] },
    })
    let seen: object = {}
    const told = (context: object) => {
      seen = context
      return null
    }
    if (each.surface === 'status') client.ui.status.register('x', told)
    else if (each.surface === 'overlay') client.ui.overlays.register('x', told)
    else client.ui.panels.register('x', told)
    const subject = subjectOf(each)
    await host.render(each.surface, 'x', { [subject]: SUBJECTS[subject] })
    expect(heldOf(seen, subject)).toEqual({ told: each.told, idAlone: each.idAlone ?? false })
    // A mount is told the same, and a context laid over it later too.
    const mounted = await host.mount(each.surface, 'x', { [subject]: SUBJECTS[subject] })
    expect(heldOf(seen, subject)).toEqual({ told: each.told, idAlone: each.idAlone ?? false })
    await mounted.rerender({ [subject]: SUBJECTS[subject] })
    expect(heldOf(seen, subject)).toEqual({ told: each.told, idAlone: each.idAlone ?? false })
    await mounted.unmount()
  })

  it.each([
    { granted: ['library.read'] as const, told: true },
    { granted: [], told: false },
  ])('goes by what the admin granted, not by what the manifest asks for: $granted', async ({ granted, told }) => {
    host = createMockHost({
      side: 'client',
      manifest: { permissions: { 'library.read': 'A reason a person reads.' }, contributes: { panels: [{ id: 'x', title: 'X', render: 'client', location: 'album' }] } },
      granted,
    })
    let seen: object = {}
    client.ui.panels.register('x', (context) => {
      seen = context
      return null
    })
    await host.render('panel', 'x', { album: SUBJECTS.album })
    expect(heldOf(seen, 'album').told).toBe(told)
  })
})
