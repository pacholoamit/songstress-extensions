// What every lesson's test starts from: a mock app of the client side given
// Playground's own manifest, and the lesson page mounted in a web app or a
// phone. A test calls `vi.resetModules()` and imports the entry
// (`await import('../../client')`) after making the host, as the starter's do.

import type { ClientInfo } from 'songstress/client'
import { createMockHost, type MockHostOptions } from 'songstress/testing'
import manifest from '../../songstress.json'

/** The web app: it draws everything. */
export const WEB: ClientInfo = { platform: 'web', ui: 3, capabilities: { clientCode: true, views: true, canvas: true, overlays: true, inAppViews: true } }

/** The macOS app, before 13.3: no canvas. */
export const MAC: ClientInfo = { platform: 'desktop', ui: 3, capabilities: { clientCode: true, views: true, canvas: false, overlays: true, inAppViews: true } }

/** A phone that runs client code: no canvas, overlay or in-app view. */
export const PHONE: ClientInfo = { platform: 'ios', ui: 3, capabilities: { clientCode: true, views: true, canvas: false, overlays: false, inAppViews: false } }

/** A mock host of the client side, as Playground's manifest asks. */
export const clientHost = (options: Omit<MockHostOptions, 'manifest' | 'side'> = {}) => createMockHost({ ...options, manifest, side: 'client' })

/** What a page is mounted with to open a lesson in an app. */
export const lessonContext = (id: string, client: ClientInfo = WEB) => ({ params: { lesson: id }, client })
