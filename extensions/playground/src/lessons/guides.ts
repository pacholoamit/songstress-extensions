// Written by "pnpm manifest:playground" from each lesson's folder. Never edit it by hand.

import type { GuidePart } from '../kit/types'
import { guide as formsGuide } from './forms/guide'
import { guide as serverOnceGuide } from './server-once/guide'
import { guide as pagesGuide } from './pages/guide'
import { guide as screensGuide } from './screens/guide'
import { guide as noticesGuide } from './notices/guide'
import { guide as askingGuide } from './asking/guide'
import { guide as commandsGuide } from './commands/guide'
import { guide as serverHooksGuide } from './server-hooks/guide'
import { guide as lifecycleGuide } from './lifecycle/guide'
import { guide as routesGuide } from './routes/guide'
import { guide as usersGuide } from './users/guide'
import { guide as providerShelfGuide } from './provider-shelf/guide'
import { guide as testServerGuide } from './test-server/guide'

/** Each lesson's live part in the server guide, by id. */
export const GUIDES: Readonly<Record<string, GuidePart>> = {
  forms: formsGuide,
  'server-once': serverOnceGuide,
  pages: pagesGuide,
  screens: screensGuide,
  notices: noticesGuide,
  asking: askingGuide,
  commands: commandsGuide,
  'server-hooks': serverHooksGuide,
  lifecycle: lifecycleGuide,
  routes: routesGuide,
  users: usersGuide,
  'provider-shelf': providerShelfGuide,
  'test-server': testServerGuide,
}
