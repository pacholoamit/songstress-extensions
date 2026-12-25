// A required setting that is empty (SPEC.md, section 5), on the mock host. While
// one is, Songstress runs nothing of the extension for whoever lacks it: this
// throws, naming the setting to give, as a test would else wait for code that
// never runs. What fills a setting in always runs: a button of the settings
// page and what its answer asks or runs, the sign-in, the lifecycle hooks
// (testdata/data/required-settings.json).

import type { CommandContext, Side } from '../api/index'
import type { createSettings } from './settings'

/** Throws while a required setting is empty for a call: `what` would not run now. `userId` is the member it is made
 * for; none for the server itself. */
export type Hold = (what: string, userId?: string) => void

export function holdFor(side: Side, settings: ReturnType<typeof createSettings>): Hold {
  return (what, userId) => {
    const lacking = settings.lacks(side, userId)
    if (lacking === undefined) return
    const whose = side === 'server' && lacking.scope === 'user' ? `, { userId: '${userId}' }` : ''
    throw new Error(
      `Songstress would not run ${what}: the required setting "${lacking.key}" is empty. Give it in createMockHost({ settings }), or save it with host.setSetting('${lacking.key}', …${whose}).`,
    )
  }
}

/** The extension's own lifecycle: heard whatever its settings hold. */
const LIFECYCLE: ReadonlySet<string> = new Set(['onInstall', 'onUpdate', 'onEnable', 'onDisable', 'onUninstall'])

/** Throws for a hook Songstress would pass by: a member's own (their event names them last) while one of theirs is
 * empty, any other while one of the server's is. */
export function holdHook(hold: Hold, hook: string, own: boolean, args: readonly unknown[]): void {
  if (LIFECYCLE.has(hook)) return
  const event = args.at(-1) as { readonly userId?: string } | undefined
  hold(hook, own ? event?.userId : undefined)
}

/** Where a command is run from when a test names no `source`: its button on the settings page, for one the manifest
 * places there alone, as a person has no other way to it; a menu, for any other. */
export function sourceOf(contributes: object | undefined, command: string): 'settings' | 'menu' {
  const menus = Object.entries((contributes as { menus?: Readonly<Record<string, readonly { command?: unknown }[]>> } | undefined)?.menus ?? {})
  const places = menus.filter(([, items]) => items.some((item) => item.command === command)).map(([place]) => place)
  return places.length === 1 && places[0] === 'settings/actions' ? 'settings' : 'menu'
}

/** Whether a command is run to fill the settings in: by a button of the settings page, or as what one's answer asked
 * or runs, which Songstress says by the place it came from. */
export const fillsIn = (context: Partial<CommandContext>): boolean => context.source === 'settings' || context.location === 'settings/actions'

/** The member a call names: its context's (its last argument), or a play's own. */
const memberIn = (args: readonly unknown[]): string | undefined =>
  [args.at(-1), args[0]].map((part) => (part as { readonly userId?: string } | null | undefined)?.userId).find(Boolean)

/** A provider as Songstress asks it: each call held for the member it names. */
export function heldProvider<Provider extends object>(hold: Hold, id: string, provider: Provider): Provider {
  return new Proxy(provider, {
    get(target, method, receiver) {
      const part: unknown = Reflect.get(target, method, receiver)
      if (typeof part !== 'function') return part
      return async (...args: unknown[]): Promise<unknown> => {
        hold(`the source "${id}"`, memberIn(args))
        return part.apply(target, args)
      }
    },
  })
}
