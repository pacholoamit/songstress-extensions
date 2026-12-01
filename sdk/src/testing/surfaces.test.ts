import { describe, expect, it } from 'vitest'
import { createSurfaces, type Surfaces } from './surfaces'
import { MEMBER } from './work'

// What a test's mock host keeps of the surfaces' state, held to the server's
// rule (the review of Phase C, M9): the server entry says whom it sets a state
// for, a member or every member in words, and a call with neither is invalid.

/** One of the answers, called as the bridge calls it. */
const ask = ({ answers }: Surfaces, name: string, ...args: unknown[]) => (answers[name] as (...given: unknown[]) => unknown)(...args)

const contributes = { sidebar: [{ id: 'inbox' }], context: [{ key: 'mood', type: 'string' }], status: [{ id: 'mood' }], overlays: [{ id: 'pet' }] }

describe('the server entry’s surfaces in the mock host', () => {
  it('are set for a member or, said in words, for every member', () => {
    const surfaces = createSurfaces(contributes, 'server')
    ask(surfaces, 'ui.sidebar.setBadge', 'inbox', 'dot', { everyone: true })
    ask(surfaces, 'ui.context.set', 'mood', 'dancing', { userId: MEMBER })
    const { state } = surfaces
    expect(state(MEMBER)).toMatchObject({ badges: { inbox: 'dot' }, context: { mood: 'dancing' } })
    expect(state('someone-else')).toMatchObject({ badges: { inbox: 'dot' }, context: {} })
  })

  it('refuse a call that names neither, as the server does', () => {
    const surfaces = createSurfaces(contributes, 'server')
    for (const who of [undefined, null, {}, { everyone: false }, { userId: '' }, { userId: MEMBER, everyone: true }]) {
      expect(() => ask(surfaces, 'ui.overlays.show', 'pet', who), JSON.stringify(who)).toThrow(/every member as \{ everyone: true \}/)
    }
  })

  it('are this device’s alone in client code, which names no one', () => {
    const surfaces = createSurfaces(contributes, 'client')
    ask(surfaces, 'ui.overlays.hide', 'pet')
    expect(surfaces.state()).toMatchObject({ overlays: { pet: false } })
  })
})
