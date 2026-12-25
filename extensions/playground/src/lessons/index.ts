// Written by "pnpm manifest:playground" from each lesson's folder. Never edit it by hand.

import { withPractice } from '../kit/course'
import { COURSE } from './course'
import { Practice as welcomePractice } from './welcome/practice'
import { Practice as createPractice } from './create/practice'
import { Practice as manifestPractice } from './manifest/practice'
import { Practice as entriesPractice } from './entries/practice'
import { Practice as permissionsPractice } from './permissions/practice'
import { Practice as sandboxPractice } from './sandbox/practice'
import { Practice as errorsPractice } from './errors/practice'
import { Practice as debuggingPractice } from './debugging/practice'
import { Practice as jsxPractice } from './jsx/practice'
import { Practice as stacksPractice } from './stacks/practice'
import { Practice as boxesPractice } from './boxes/practice'
import { Practice as tabsPractice } from './tabs/practice'
import { Practice as textPractice } from './text/practice'
import { Practice as glyphsPractice } from './glyphs/practice'
import { Practice as imagesPractice } from './images/practice'
import { Practice as spritesPractice } from './sprites/practice'
import { Practice as feedbackPractice } from './feedback/practice'
import { Practice as buttonsPractice } from './buttons/practice'
import { Practice as togglesPractice } from './toggles/practice'
import { Practice as sliderPractice } from './slider/practice'
import { Practice as choicesPractice } from './choices/practice'
import { Practice as textInputPractice } from './text-input/practice'
import { Practice as datesPractice } from './dates/practice'
import { Practice as handlersPractice } from './handlers/practice'
import { Practice as formsPractice } from './forms/practice'
import { Practice as listsPractice } from './lists/practice'
import { Practice as tablesPractice } from './tables/practice'
import { Practice as treesPractice } from './trees/practice'
import { Practice as shelvesPractice } from './shelves/practice'
import { Practice as libraryItemsPractice } from './library-items/practice'
import { Practice as useStatePractice } from './use-state/practice'
import { Practice as effectsPractice } from './effects/practice'
import { Practice as asyncPractice } from './async/practice'
import { Practice as storesPractice } from './stores/practice'
import { Practice as storedPractice } from './stored/practice'
import { Practice as storagePractice } from './storage/practice'
import { Practice as offlinePractice } from './offline/practice'
import { Practice as serverOncePractice } from './server-once/practice'
import { Practice as pagesPractice } from './pages/practice'
import { Practice as screensPractice } from './screens/practice'
import { Practice as panelsPractice } from './panels/practice'
import { Practice as statusPractice } from './status/practice'
import { Practice as sidebarPractice } from './sidebar/practice'
import { Practice as menusPractice } from './menus/practice'
import { Practice as contextPractice } from './context/practice'
import { Practice as noticesPractice } from './notices/practice'
import { Practice as askingPractice } from './asking/practice'
import { Practice as overlaysPractice } from './overlays/practice'
import { Practice as canvasPractice } from './canvas/practice'
import { Practice as viewsPractice } from './views/practice'
import { Practice as livePractice } from './live/practice'
import { Practice as commandsPractice } from './commands/practice'
import { Practice as adminsPractice } from './admins/practice'
import { Practice as serverHooksPractice } from './server-hooks/practice'
import { Practice as lifecyclePractice } from './lifecycle/practice'
import { Practice as crashesPractice } from './crashes/practice'
import { Practice as jobsPractice } from './jobs/practice'
import { Practice as routesPractice } from './routes/practice'
import { Practice as networkPractice } from './network/practice'
import { Practice as helpersPractice } from './helpers/practice'
import { Practice as libraryPractice } from './library/practice'
import { Practice as listeningPractice } from './listening/practice'
import { Practice as lyricsPractice } from './lyrics/practice'
import { Practice as libraryWritePractice } from './library-write/practice'
import { Practice as acquirePractice } from './acquire/practice'
import { Practice as filesPractice } from './files/practice'
import { Practice as playerReadPractice } from './player-read/practice'
import { Practice as playerAskPractice } from './player-ask/practice'
import { Practice as queuePractice } from './queue/practice'
import { Practice as appEventsPractice } from './app-events/practice'
import { Practice as usersPractice } from './users/practice'
import { Practice as providersPractice } from './providers/practice'
import { Practice as providerSearchPractice } from './provider-search/practice'
import { Practice as providerShelfPractice } from './provider-shelf/practice'
import { Practice as providerLyricsPractice } from './provider-lyrics/practice'
import { Practice as providerMetadataPractice } from './provider-metadata/practice'
import { Practice as providerScrobblePractice } from './provider-scrobble/practice'
import { Practice as providerPlayPractice } from './provider-play/practice'
import { Practice as themesPractice } from './themes/practice'
import { Practice as coloursPractice } from './colours/practice'
import { Practice as settingsPractice } from './settings/practice'
import { Practice as requiredPractice } from './required/practice'
import { Practice as signInPractice } from './sign-in/practice'
import { Practice as secretsPractice } from './secrets/practice'
import { Practice as mockHostPractice } from './mock-host/practice'
import { Practice as mountPractice } from './mount/practice'
import { Practice as testServerPractice } from './test-server/practice'
import { Practice as checkPractice } from './check/practice'
import { Practice as versionsPractice } from './versions/practice'
import { Practice as devPackPractice } from './dev-pack/practice'
import { Practice as publishPractice } from './publish/practice'
import { Practice as agentsPractice } from './agents/practice'

/** Every written lesson, in course order, with its live part. */
export const LESSONS = withPractice(COURSE, {
  welcome: welcomePractice,
  create: createPractice,
  manifest: manifestPractice,
  entries: entriesPractice,
  permissions: permissionsPractice,
  sandbox: sandboxPractice,
  errors: errorsPractice,
  debugging: debuggingPractice,
  jsx: jsxPractice,
  stacks: stacksPractice,
  boxes: boxesPractice,
  tabs: tabsPractice,
  text: textPractice,
  glyphs: glyphsPractice,
  images: imagesPractice,
  sprites: spritesPractice,
  feedback: feedbackPractice,
  buttons: buttonsPractice,
  toggles: togglesPractice,
  slider: sliderPractice,
  choices: choicesPractice,
  'text-input': textInputPractice,
  dates: datesPractice,
  handlers: handlersPractice,
  forms: formsPractice,
  lists: listsPractice,
  tables: tablesPractice,
  trees: treesPractice,
  shelves: shelvesPractice,
  'library-items': libraryItemsPractice,
  'use-state': useStatePractice,
  effects: effectsPractice,
  async: asyncPractice,
  stores: storesPractice,
  stored: storedPractice,
  storage: storagePractice,
  offline: offlinePractice,
  'server-once': serverOncePractice,
  pages: pagesPractice,
  screens: screensPractice,
  panels: panelsPractice,
  status: statusPractice,
  sidebar: sidebarPractice,
  menus: menusPractice,
  context: contextPractice,
  notices: noticesPractice,
  asking: askingPractice,
  overlays: overlaysPractice,
  canvas: canvasPractice,
  views: viewsPractice,
  live: livePractice,
  commands: commandsPractice,
  admins: adminsPractice,
  'server-hooks': serverHooksPractice,
  lifecycle: lifecyclePractice,
  crashes: crashesPractice,
  jobs: jobsPractice,
  routes: routesPractice,
  network: networkPractice,
  helpers: helpersPractice,
  library: libraryPractice,
  listening: listeningPractice,
  lyrics: lyricsPractice,
  'library-write': libraryWritePractice,
  acquire: acquirePractice,
  files: filesPractice,
  'player-read': playerReadPractice,
  'player-ask': playerAskPractice,
  queue: queuePractice,
  'app-events': appEventsPractice,
  users: usersPractice,
  providers: providersPractice,
  'provider-search': providerSearchPractice,
  'provider-shelf': providerShelfPractice,
  'provider-lyrics': providerLyricsPractice,
  'provider-metadata': providerMetadataPractice,
  'provider-scrobble': providerScrobblePractice,
  'provider-play': providerPlayPractice,
  themes: themesPractice,
  colours: coloursPractice,
  settings: settingsPractice,
  required: requiredPractice,
  'sign-in': signInPractice,
  secrets: secretsPractice,
  'mock-host': mockHostPractice,
  mount: mountPractice,
  'test-server': testServerPractice,
  check: checkPractice,
  versions: versionsPractice,
  'dev-pack': devPackPractice,
  publish: publishPractice,
  agents: agentsPractice,
})
