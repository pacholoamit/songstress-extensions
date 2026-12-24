// What every lesson's test starts from: a mock app of the client side given
// Playground's own manifest, and the lesson page mounted in a web app or a
// phone. A test calls `vi.resetModules()` and imports the entry
// (`await import('../../client')`) after making the host, as the starter's do.
// A lesson with a server part runs it first on a mock server (`serverHost`,
// after `vi.resetModules()` too), takes that away, then makes the app's: one
// mock host is there at a time, and what the server kept for the member
// reaches the page by `setStored`.

import type { ClientInfo, CommandContext, CommandOutcome, JsonValue, PermissionName, SettingChange, SettingValue } from 'songstress/client'
import { songstress } from 'songstress/server'
import { createMockHost, type MockHost, type MockHostOptions } from 'songstress/testing'
import manifest from '../../songstress.json'

/** The member a mock host runs code for. */
const MEMBER = 'member'

// Each app below is of API 0.1.17 or later: it says `redraws`, and draws a page
// the server renders again once a command run from it ends. OLDER is not.

/** The web app: it draws everything. */
export const WEB: ClientInfo = { platform: 'web', ui: 3, capabilities: { clientCode: true, views: true, canvas: true, overlays: true, inAppViews: true, redraws: true } }

/** The macOS app, before 13.3: no canvas, and an in-app view opens in the browser (SPEC section 6), as in the Linux
 * app. */
export const MAC: ClientInfo = { platform: 'desktop', ui: 3, capabilities: { clientCode: true, views: true, canvas: false, overlays: true, inAppViews: false, redraws: true } }

/** The Windows app: it draws everything, in-app views too. */
export const WINDOWS: ClientInfo = { ...WEB, platform: 'desktop' }

/** A phone that runs client code: no canvas, overlay or in-app view. */
export const PHONE: ClientInfo = { platform: 'ios', ui: 3, capabilities: { clientCode: true, views: true, canvas: false, overlays: false, inAppViews: false, redraws: true } }

/** A phone's build from a store: it runs no client code, so the sidebar opens the guide, drawn by the server. */
export const STORE: ClientInfo = { platform: 'ios', ui: 3, capabilities: { clientCode: false, views: false, canvas: false, overlays: false, inAppViews: false, redraws: true } }

/** An app older than API 0.1.17 that runs no client code, so the sidebar opens the guide there: a desktop app on
 * Windows or Linux not yet updated. It leaves `redraws` out: it draws a page the server renders again only when told
 * (`ui.refresh`, or a command that answers `refresh`), never because a command run from the page ended. */
export const OLDER: ClientInfo = { platform: 'desktop', ui: 3, capabilities: { clientCode: false, views: false, canvas: false, overlays: false, inAppViews: false } }

/** Every permission Playground's manifest asks for. */
export const ASKED = Object.keys(manifest.permissions) as PermissionName[]

/** Every permission it asks for but `left`: what a mock host's `granted` or `setGranted` is given to withhold it. */
export const allBut = (...left: readonly PermissionName[]): PermissionName[] => ASKED.filter((name) => !left.includes(name))

/** The apps the guide is tried in, as a test names each: one that draws a page again once a command run from it
 * ends, and one older, which draws it only when told. */
export const GUIDE_APPS: readonly (readonly [string, ClientInfo])[] = [
  ['an app of API 0.1.17 or later', STORE],
  ['an app older than API 0.1.17', OLDER],
]

/** What the guide's lesson page is mounted with, in an app that runs no client code. */
export const guideContext = (id: string, client: ClientInfo = STORE) => ({ params: { lesson: id }, client })

/** A mock host of the client side, as Playground's manifest asks. */
export const clientHost = (options: Omit<MockHostOptions, 'manifest' | 'side'> = {}) => createMockHost({ ...options, manifest, side: 'client' })

/** What a page is mounted with to open a lesson in an app. */
export const lessonContext = (id: string, client: ClientInfo = WEB) => ({ params: { lesson: id }, client })

/** A mock server, as Playground's manifest asks, with Playground's server entry loaded on it: the test calls
 * `vi.resetModules()` first, so the entry runs again and registers on this host. */
export async function serverHost(options: Omit<MockHostOptions, 'manifest' | 'side'> = {}): Promise<MockHost> {
  const host = createMockHost({ ...options, manifest, side: 'server' })
  await import('../server')
  return host
}

/** One run of a server command, as the app would make it. */
export interface ServerRun {
  readonly input?: unknown
  readonly context?: Partial<CommandContext>
}

/** What a server command did in one run: what it answered, and what it then kept under the lesson's key for the member. */
export interface Recorded {
  readonly outcome: CommandOutcome | undefined
  readonly kept: JsonValue | undefined
}

/** Runs a server command on a mock server (`serverHost`, after `vi.resetModules()`), once for each run given, and
 * records what each did. */
export async function onServer(
  command: string,
  key: string,
  runs: readonly ServerRun[],
  options: Omit<MockHostOptions, 'manifest' | 'side'> = {},
): Promise<Recorded[]> {
  const host = await serverHost(options)
  try {
    const recorded: Recorded[] = []
    for (const run of runs) {
      const outcome = await host.run(command, run.input, run.context)
      recorded.push({ outcome, kept: await songstress.storage.get<JsonValue>(key, { userId: MEMBER }) })
    }
    return recorded
  } finally {
    host.remove()
  }
}

/** Stands in, in the app, for a server command: its runs answer what the server's did, in order, and what the server
 * kept reaches the page, as a write of server code's does. */
export function standIn(app: MockHost, command: string, key: string, recorded: readonly Recorded[]): void {
  let at = 0
  songstress.commands.register(command, async () => {
    const run = recorded[at]
    at += 1
    if (!run) throw new Error(`${command} ran ${at} times; the server's runs recorded ${recorded.length}`)
    await app.setStored(key, run.kept)
    return run.outcome
  })
}

/** Settings a test changes while code runs, as a member changes them in Settings: the mock host's options that
 * answer them, and `change`, which tells every `settings.onChange` listener (`useSetting`'s too). The mock host
 * hands a test only the last listener (`registered`); an app tells them all. */
export function liveSettings(initial: Readonly<Record<string, SettingValue | undefined>>) {
  const values: Record<string, SettingValue | undefined> = { ...initial }
  const listeners = new Set<(change: SettingChange) => unknown>()
  const options: Omit<MockHostOptions, 'manifest' | 'side'> = {
    settings: Object.fromEntries(Object.keys(values).map((key) => [key, () => values[key]])),
    answers: {
      'settings.onChange': (listener: (change: SettingChange) => unknown) => {
        listeners.add(listener)
        return { dispose: () => listeners.delete(listener) }
      },
    },
  }
  return {
    options,
    async change(key: string, value: SettingValue | undefined): Promise<void> {
      values[key] = value
      for (const listener of [...listeners]) await listener({ key, value })
    },
  }
}
