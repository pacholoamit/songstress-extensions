// The guide's pages are drawn by the server, in an app that runs no client
// code. An app of API 0.1.17 or later says `redraws` in the client it tells a
// command, and draws the page a command ran from again once the command
// ends. An older app leaves it out: it draws the page again only when told.
// So a command run from the guide's page that changes what the page shows
// calls `drawGuideInOlderApps` once it has, the one place Playground tells an
// older app (API 0.1.17's line, SPEC section 10, Actions). A newer app is told
// nothing, so the page is never drawn twice.

import { type CommandContext, songstress } from 'songstress/server'

/** The guide's pages: its home, and a lesson. */
type GuidePage = 'guide' | 'guide-lesson'

/** Tells the guide's page the command ran from to draw again, in an app older than API 0.1.17 alone. */
export async function drawGuideInOlderApps(context: Pick<CommandContext, 'client' | 'userId'>, page: GuidePage = 'guide-lesson'): Promise<void> {
  if (!context.client?.capabilities.redraws) await songstress.ui.refresh({ page }, { userId: context.userId })
}
