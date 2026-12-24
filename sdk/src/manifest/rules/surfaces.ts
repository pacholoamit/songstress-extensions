// SIDEBAR_TARGET and OVERLAY_CONTENT: what a sidebar entry opens or runs, and
// what an overlay draws, must be one thing the manifest declares.

import { pointerOf } from '../pointer'
import type { Contributes, Overlay, SidebarEntry } from '../types.generated'
import type { Rule } from './rule'

const TARGETS = ['page', 'view', 'command'] as const

/** The ids a sidebar entry's target may name, by the kind of target. */
function declaredOf(contributes: Contributes, kind: (typeof TARGETS)[number]): string[] {
  const list = kind === 'page' ? contributes.pages : kind === 'view' ? contributes.views : contributes.commands
  return (list ?? []).map((item) => item.id)
}

/** Why an entry's target is wrong; null when it names exactly one declared one. */
function wrongTarget(entry: SidebarEntry, contributes: Contributes): string | null {
  const named = TARGETS.filter((kind) => entry[kind] !== undefined)
  const [kind] = named
  if (named.length !== 1 || kind === undefined) {
    return `"${entry.id}" names ${named.length === 0 ? 'none' : named.join(' and ')} of page, view and command: name one.`
  }
  const id = entry[kind] ?? ''
  return declaredOf(contributes, kind).includes(id) ? null : `"${id}" is not one of contributes.${kind}s.`
}

/** Why an overlay's content is wrong; null when it names one it can draw. */
function wrongContent(overlay: Overlay, contributes: Contributes): string | null {
  const render = overlay.render !== undefined
  const view = overlay.view !== undefined
  if (render === view) return `"${overlay.id}" names ${render ? 'both render and view' : 'neither render nor view'}: name one.`
  if (!view) return null
  const declared = contributes.views?.find((item) => item.id === overlay.view)
  if (!declared) return `"${overlay.view}" is not one of contributes.views.`
  return declared.inApp ? null : `"${overlay.view}" is not an in-app view: an overlay draws one with "inApp": true.`
}

export const sidebarTargets: Rule = (manifest, report) => {
  const contributes = manifest.contributes ?? {}
  contributes.sidebar?.forEach((entry, index) => {
    const why = wrongTarget(entry, contributes)
    if (why) report('SIDEBAR_TARGET', pointerOf('contributes', 'sidebar', index), why)
  })
}

export const overlayContent: Rule = (manifest, report) => {
  const contributes = manifest.contributes ?? {}
  contributes.overlays?.forEach((overlay, index) => {
    const why = wrongContent(overlay, contributes)
    if (why) report('OVERLAY_CONTENT', pointerOf('contributes', 'overlays', index), why)
  })
}
