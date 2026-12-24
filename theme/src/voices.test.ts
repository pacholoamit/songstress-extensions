import { describe, expect, it } from 'vitest'
import { SONGSTRESS } from './base'
import { contrast } from './color'
import { resolveVariant } from './resolve'
import { WORDS } from './rules'
import type { ThemeVariant } from './tokens'
import { WASH, voicesOnStage, voicesOverArtwork, washed } from './voices'

/** A look the rules pass whose third voice and status colours are marks, not words: 3:1 on its stage. */
const QUIET: ThemeVariant = resolveVariant(
  {
    name: 'Quiet',
    appearance: 'dark',
    colors: { background: '#1e1e2e', surface: '#313244', 'surface.raised': '#383a4c', text: '#cdd6f4', 'text.faint': '#7f849c' },
  },
  SONGSTRESS.dark,
)

const GROUNDS = ['background', 'surface', 'surface.raised'] as const
const VOICES = ['text.muted', 'text.faint', 'success', 'warning', 'danger', 'info'] as const

describe('a look’s voices where words are written in them', () => {
  it('reads every voice at 4.5:1 on the stage, a grouped surface and what is raised on it', () => {
    const before = QUIET.colors
    expect(contrast(before['text.faint'], before['surface.raised'])).toBeLessThan(WORDS)
    const { colors } = voicesOnStage(QUIET)
    for (const voice of VOICES) for (const ground of GROUNDS) expect(contrast(colors[voice], colors[ground]), `${voice} on ${ground}`).toBeGreaterThanOrEqual(WORDS)
  })

  it('leaves the text, the grounds and the accent as the look has them, and a voice that holds where it is', () => {
    const { colors } = voicesOnStage(QUIET)
    for (const kept of ['text', 'background', 'surface', 'surface.raised', 'accent', 'accent.fill'] as const) expect(colors[kept]).toBe(QUIET.colors[kept])
    expect(voicesOnStage(voicesOnStage(QUIET)).colors).toEqual(colors)
  })

  it('never asks a voice past the text’s own ratio', () => {
    const dim: ThemeVariant = { ...QUIET, colors: { ...QUIET.colors, text: '#8a8fa8' } }
    const most = Math.min(...GROUNDS.map((ground) => contrast(dim.colors.text, dim.colors[ground])))
    expect(most).toBeLessThan(WORDS)
    const { colors } = voicesOnStage(dim)
    for (const voice of VOICES) expect(Math.min(...GROUNDS.map((ground) => contrast(colors[voice], colors[ground])))).toBeGreaterThanOrEqual(most - 0.01)
  })

  it('stands the player’s voices further from the stage, under a capsule’s wash, in a dark look and a light one', () => {
    for (const look of [QUIET, resolveVariant({ name: 'Day', appearance: 'light', colors: { background: '#eff1f5', text: '#4c4f69' } }, SONGSTRESS.light)]) {
      const { colors } = voicesOverArtwork(look)
      const stage = washed(colors.background, colors.text, WASH.voice)
      const most = contrast(colors.text, stage)
      expect(contrast(colors['text.muted'], stage)).toBeGreaterThanOrEqual(Math.min(6.3, most) - 0.01)
      for (const voice of ['text.faint', 'accent', 'success', 'warning', 'danger', 'info'] as const) {
        expect(contrast(colors[voice], stage), `${look.name}: ${voice}`).toBeGreaterThanOrEqual(Math.min(5.6, most) - 0.01)
      }
      expect(colors.text).toBe(look.colors.text)
      expect(colors.background).toBe(look.colors.background)
    }
  })
})
