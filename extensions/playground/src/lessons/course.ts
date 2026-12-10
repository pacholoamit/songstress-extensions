// Written by "pnpm manifest:playground" from each lesson's folder. Never edit it by hand.

import type { LessonData } from '../kit/types'
import { lesson as welcomeLesson } from './welcome/lesson'
import { lesson as createLesson } from './create/lesson'
import { lesson as manifestLesson } from './manifest/lesson'
import { lesson as entriesLesson } from './entries/lesson'
import { lesson as permissionsLesson } from './permissions/lesson'
import { lesson as sandboxLesson } from './sandbox/lesson'
import { lesson as errorsLesson } from './errors/lesson'
import { lesson as debuggingLesson } from './debugging/lesson'
import debuggingCode2 from './debugging/piece.json'
import { lesson as jsxLesson } from './jsx/lesson'
import { lesson as stacksLesson } from './stacks/lesson'
import { lesson as boxesLesson } from './boxes/lesson'
import { lesson as tabsLesson } from './tabs/lesson'
import { lesson as textLesson } from './text/lesson'
import { lesson as glyphsLesson } from './glyphs/lesson'
import { lesson as imagesLesson } from './images/lesson'
import imagesCode1 from './images/piece.json'
import { lesson as spritesLesson } from './sprites/lesson'
import { lesson as feedbackLesson } from './feedback/lesson'
import { lesson as buttonsLesson } from './buttons/lesson'
import { lesson as togglesLesson } from './toggles/lesson'
import { lesson as sliderLesson } from './slider/lesson'
import { lesson as choicesLesson } from './choices/lesson'
import { lesson as textInputLesson } from './text-input/lesson'
import { lesson as datesLesson } from './dates/lesson'
import { lesson as handlersLesson } from './handlers/lesson'
import handlersCode2 from './handlers/piece.json'
import { lesson as formsLesson } from './forms/lesson'
import formsCode2 from './forms/piece.json'
import { lesson as listsLesson } from './lists/lesson'
import { lesson as tablesLesson } from './tables/lesson'
import { lesson as treesLesson } from './trees/lesson'
import { lesson as shelvesLesson } from './shelves/lesson'
import { lesson as libraryItemsLesson } from './library-items/lesson'
import libraryItemsCode1 from './library-items/piece.json'
import { lesson as useStateLesson } from './use-state/lesson'
import { lesson as effectsLesson } from './effects/lesson'
import { lesson as asyncLesson } from './async/lesson'
import { lesson as storesLesson } from './stores/lesson'
import { lesson as storedLesson } from './stored/lesson'
import storedCode2 from './stored/piece.json'
import { lesson as storageLesson } from './storage/lesson'
import storageCode3 from './storage/piece.json'
import { lesson as serverOnceLesson } from './server-once/lesson'
import serverOnceCode2 from './server-once/piece.json'
import { lesson as pagesLesson } from './pages/lesson'
import pagesCode2 from './pages/piece.json'
import { lesson as screensLesson } from './screens/lesson'
import { lesson as panelsLesson } from './panels/lesson'
import panelsCode2 from './panels/piece.json'
import { lesson as statusLesson } from './status/lesson'
import statusCode2 from './status/piece.json'
import { lesson as sidebarLesson } from './sidebar/lesson'
import { lesson as menusLesson } from './menus/lesson'
import menusCode2 from './menus/piece.json'
import { lesson as contextLesson } from './context/lesson'
import contextCode3 from './context/piece.json'
import { lesson as noticesLesson } from './notices/lesson'
import noticesCode2 from './notices/piece.json'
import { lesson as askingLesson } from './asking/lesson'
import askingCode2 from './asking/piece.json'
import { lesson as overlaysLesson } from './overlays/lesson'
import overlaysCode3 from './overlays/piece.json'
import { lesson as canvasLesson } from './canvas/lesson'
import { lesson as viewsLesson } from './views/lesson'
import viewsCode5 from './views/piece.json'
import { lesson as liveLesson } from './live/lesson'
import liveCode2 from './live/piece.json'
import { lesson as commandsLesson } from './commands/lesson'
import commandsCode2 from './commands/piece.json'
import { lesson as serverHooksLesson } from './server-hooks/lesson'
import serverHooksCode2 from './server-hooks/piece.json'
import { lesson as lifecycleLesson } from './lifecycle/lesson'
import lifecycleCode2 from './lifecycle/piece.json'
import { lesson as jobsLesson } from './jobs/lesson'
import jobsCode2 from './jobs/piece.json'
import { lesson as routesLesson } from './routes/lesson'
import routesCode2 from './routes/piece.json'
import { lesson as networkLesson } from './network/lesson'
import networkCode2 from './network/piece.json'
import { lesson as helpersLesson } from './helpers/lesson'
import helpersCode2 from './helpers/piece.json'
import { lesson as libraryLesson } from './library/lesson'
import libraryCode2 from './library/piece.json'
import { lesson as listeningLesson } from './listening/lesson'
import listeningCode1 from './listening/piece.json'
import { lesson as lyricsLesson } from './lyrics/lesson'
import lyricsCode1 from './lyrics/piece.json'
import { lesson as libraryWriteLesson } from './library-write/lesson'
import libraryWriteCode3 from './library-write/piece.json'
import { lesson as acquireLesson } from './acquire/lesson'
import { lesson as filesLesson } from './files/lesson'
import filesCode2 from './files/piece.json'
import { lesson as playerReadLesson } from './player-read/lesson'
import playerReadCode1 from './player-read/piece.json'
import { lesson as playerAskLesson } from './player-ask/lesson'
import playerAskCode1 from './player-ask/piece.json'
import { lesson as queueLesson } from './queue/lesson'
import queueCode1 from './queue/piece.json'
import { lesson as appEventsLesson } from './app-events/lesson'
import appEventsCode2 from './app-events/piece.json'
import { lesson as usersLesson } from './users/lesson'
import usersCode1 from './users/piece.json'
import { lesson as providersLesson } from './providers/lesson'
import providersCode2 from './providers/piece.json'
import { lesson as providerSearchLesson } from './provider-search/lesson'
import providerSearchCode1 from './provider-search/piece.json'
import { lesson as providerLyricsLesson } from './provider-lyrics/lesson'
import providerLyricsCode1 from './provider-lyrics/piece.json'
import { lesson as providerMetadataLesson } from './provider-metadata/lesson'
import providerMetadataCode1 from './provider-metadata/piece.json'
import { lesson as providerScrobbleLesson } from './provider-scrobble/lesson'
import providerScrobbleCode1 from './provider-scrobble/piece.json'
import { lesson as providerPlayLesson } from './provider-play/lesson'
import providerPlayCode1 from './provider-play/piece.json'
import { lesson as themesLesson } from './themes/lesson'
import themesCode0 from './themes/playground.json'
import themesCode4 from './themes/piece.json'
import { lesson as coloursLesson } from './colours/lesson'
import { lesson as settingsLesson } from './settings/lesson'
import settingsCode2 from './settings/piece.json'
import { lesson as signInLesson } from './sign-in/lesson'
import signInCode2 from './sign-in/piece.json'
import { lesson as secretsLesson } from './secrets/lesson'
import secretsCode2 from './secrets/piece.json'
import { lesson as mockHostLesson } from './mock-host/lesson'
import { lesson as mountLesson } from './mount/lesson'
import { lesson as testServerLesson } from './test-server/lesson'
import { lesson as checkLesson } from './check/lesson'
import { lesson as versionsLesson } from './versions/lesson'
import { lesson as devPackLesson } from './dev-pack/lesson'
import { lesson as publishLesson } from './publish/lesson'
import { lesson as agentsLesson } from './agents/lesson'

/** Every written lesson's words, facts and code, in course order: what both entries hold. */
export const COURSE: readonly LessonData[] = [
  { ...welcomeLesson, sources: { 'example.tsx': null } },
  { ...createLesson, sources: { 'example.tsx': null } },
  { ...manifestLesson, sources: { 'example.tsx': null } },
  { ...entriesLesson, sources: { 'example.tsx': null } },
  { ...permissionsLesson, sources: { 'example.tsx': null, 'stands.tsx': null } },
  { ...sandboxLesson, sources: { 'example.tsx': null, 'limits.tsx': null } },
  { ...errorsLesson, sources: { 'example.tsx': null } },
  { ...debuggingLesson, sources: { 'example.tsx': null, 'server.ts': null, 'piece.json': `${JSON.stringify(debuggingCode2, null, 2)}\n` } },
  { ...jsxLesson, sources: { 'example.tsx': null } },
  { ...stacksLesson, sources: { 'example.tsx': null } },
  { ...boxesLesson, sources: { 'example.tsx': null } },
  { ...tabsLesson, sources: { 'example.tsx': null } },
  { ...textLesson, sources: { 'example.tsx': null } },
  { ...glyphsLesson, sources: { 'example.tsx': null } },
  { ...imagesLesson, sources: { 'example.tsx': null, 'piece.json': `${JSON.stringify(imagesCode1, null, 2)}\n` } },
  { ...spritesLesson, sources: { 'example.tsx': null } },
  { ...feedbackLesson, sources: { 'example.tsx': null } },
  { ...buttonsLesson, sources: { 'example.tsx': null } },
  { ...togglesLesson, sources: { 'example.tsx': null } },
  { ...sliderLesson, sources: { 'example.tsx': null } },
  { ...choicesLesson, sources: { 'example.tsx': null } },
  { ...textInputLesson, sources: { 'example.tsx': null } },
  { ...datesLesson, sources: { 'example.tsx': null } },
  { ...handlersLesson, sources: { 'example.tsx': null, 'server.ts': null, 'piece.json': `${JSON.stringify(handlersCode2, null, 2)}\n` } },
  { ...formsLesson, sources: { 'server.ts': null, 'example.tsx': null, 'piece.json': `${JSON.stringify(formsCode2, null, 2)}\n` } },
  { ...listsLesson, sources: { 'example.tsx': null, 'screen.ts': null } },
  { ...tablesLesson, sources: { 'example.tsx': null } },
  { ...treesLesson, sources: { 'example.tsx': null, 'screen.ts': null } },
  { ...shelvesLesson, sources: { 'example.tsx': null, 'screen.ts': null } },
  { ...libraryItemsLesson, sources: { 'example.tsx': null, 'piece.json': `${JSON.stringify(libraryItemsCode1, null, 2)}\n` } },
  { ...useStateLesson, sources: { 'example.tsx': null } },
  { ...effectsLesson, sources: { 'example.tsx': null } },
  { ...asyncLesson, sources: { 'example.tsx': null } },
  { ...storesLesson, sources: { 'example.tsx': null, 'store.ts': null } },
  { ...storedLesson, sources: { 'example.tsx': null, 'server.ts': null, 'piece.json': `${JSON.stringify(storedCode2, null, 2)}\n` } },
  { ...storageLesson, sources: { 'example.tsx': null, 'count.tsx': null, 'server.ts': null, 'piece.json': `${JSON.stringify(storageCode3, null, 2)}\n` } },
  { ...serverOnceLesson, sources: { 'server.tsx': null, 'example.tsx': null, 'piece.json': `${JSON.stringify(serverOnceCode2, null, 2)}\n` } },
  { ...pagesLesson, sources: { 'example.tsx': null, 'server.ts': null, 'piece.json': `${JSON.stringify(pagesCode2, null, 2)}\n` } },
  { ...screensLesson, sources: { 'kinds.ts': null, 'example.tsx': null } },
  { ...panelsLesson, sources: { 'server.ts': null, 'example.tsx': null, 'piece.json': `${JSON.stringify(panelsCode2, null, 2)}\n` } },
  { ...statusLesson, sources: { 'server.ts': null, 'example.tsx': null, 'piece.json': `${JSON.stringify(statusCode2, null, 2)}\n` } },
  { ...sidebarLesson, sources: { 'example.tsx': null } },
  { ...menusLesson, sources: { 'example.tsx': null, 'server.ts': null, 'piece.json': `${JSON.stringify(menusCode2, null, 2)}\n` } },
  { ...contextLesson, sources: { 'example.tsx': null, 'keys.ts': null, 'server.ts': null, 'piece.json': `${JSON.stringify(contextCode3, null, 2)}\n` } },
  { ...noticesLesson, sources: { 'example.tsx': null, 'server.ts': null, 'piece.json': `${JSON.stringify(noticesCode2, null, 2)}\n` } },
  { ...askingLesson, sources: { 'example.tsx': null, 'server.ts': null, 'piece.json': `${JSON.stringify(askingCode2, null, 2)}\n` } },
  { ...overlaysLesson, sources: { 'server.ts': null, 'example.tsx': null, 'overlay.test.ts': null, 'piece.json': `${JSON.stringify(overlaysCode3, null, 2)}\n` } },
  { ...canvasLesson, sources: { 'example.tsx': null, 'webgl.tsx': null } },
  { ...viewsLesson, sources: { 'example.tsx': null, 'scope.ts': null, 'scope.html': null, 'scope.test.ts': null, 'weigh.ts': null, 'piece.json': `${JSON.stringify(viewsCode5, null, 2)}\n` } },
  { ...liveLesson, sources: { 'example.tsx': null, 'server.ts': null, 'piece.json': `${JSON.stringify(liveCode2, null, 2)}\n` } },
  { ...commandsLesson, sources: { 'example.tsx': null, 'server.ts': null, 'piece.json': `${JSON.stringify(commandsCode2, null, 2)}\n` } },
  { ...serverHooksLesson, sources: { 'server.ts': null, 'example.tsx': null, 'piece.json': `${JSON.stringify(serverHooksCode2, null, 2)}\n` } },
  { ...lifecycleLesson, sources: { 'server.ts': null, 'example.tsx': null, 'piece.json': `${JSON.stringify(lifecycleCode2, null, 2)}\n` } },
  { ...jobsLesson, sources: { 'server.ts': null, 'example.tsx': null, 'piece.json': `${JSON.stringify(jobsCode2, null, 2)}\n` } },
  { ...routesLesson, sources: { 'server.ts': null, 'example.tsx': null, 'piece.json': `${JSON.stringify(routesCode2, null, 2)}\n` } },
  { ...networkLesson, sources: { 'server.ts': null, 'example.tsx': null, 'piece.json': `${JSON.stringify(networkCode2, null, 2)}\n` } },
  { ...helpersLesson, sources: { 'server.ts': null, 'example.tsx': null, 'piece.json': `${JSON.stringify(helpersCode2, null, 2)}\n` } },
  { ...libraryLesson, sources: { 'example.tsx': null, 'server.ts': null, 'piece.json': `${JSON.stringify(libraryCode2, null, 2)}\n` } },
  { ...listeningLesson, sources: { 'example.tsx': null, 'piece.json': `${JSON.stringify(listeningCode1, null, 2)}\n` } },
  { ...lyricsLesson, sources: { 'example.tsx': null, 'piece.json': `${JSON.stringify(lyricsCode1, null, 2)}\n` } },
  { ...libraryWriteLesson, sources: { 'server.ts': null, 'marks.ts': null, 'example.tsx': null, 'piece.json': `${JSON.stringify(libraryWriteCode3, null, 2)}\n` } },
  { ...acquireLesson, sources: { 'find.ts': null, 'example.tsx': null } },
  { ...filesLesson, sources: { 'example.tsx': null, 'server.ts': null, 'piece.json': `${JSON.stringify(filesCode2, null, 2)}\n` } },
  { ...playerReadLesson, sources: { 'example.tsx': null, 'piece.json': `${JSON.stringify(playerReadCode1, null, 2)}\n` } },
  { ...playerAskLesson, sources: { 'example.tsx': null, 'piece.json': `${JSON.stringify(playerAskCode1, null, 2)}\n` } },
  { ...queueLesson, sources: { 'example.tsx': null, 'piece.json': `${JSON.stringify(queueCode1, null, 2)}\n` } },
  { ...appEventsLesson, sources: { 'client.ts': null, 'example.tsx': null, 'piece.json': `${JSON.stringify(appEventsCode2, null, 2)}\n` } },
  { ...usersLesson, sources: { 'server.ts': null, 'piece.json': `${JSON.stringify(usersCode1, null, 2)}\n` } },
  { ...providersLesson, sources: { 'example.tsx': null, 'source.ts': null, 'piece.json': `${JSON.stringify(providersCode2, null, 2)}\n` } },
  { ...providerSearchLesson, sources: { 'server.ts': null, 'piece.json': `${JSON.stringify(providerSearchCode1, null, 2)}\n` } },
  { ...providerLyricsLesson, sources: { 'server.ts': null, 'piece.json': `${JSON.stringify(providerLyricsCode1, null, 2)}\n` } },
  { ...providerMetadataLesson, sources: { 'server.ts': null, 'piece.json': `${JSON.stringify(providerMetadataCode1, null, 2)}\n` } },
  { ...providerScrobbleLesson, sources: { 'server.ts': null, 'piece.json': `${JSON.stringify(providerScrobbleCode1, null, 2)}\n` } },
  { ...providerPlayLesson, sources: { 'server.ts': null, 'piece.json': `${JSON.stringify(providerPlayCode1, null, 2)}\n` } },
  { ...themesLesson, sources: { 'playground.json': `${JSON.stringify(themesCode0, null, 2)}\n`, 'client.ts': null, 'example.tsx': null, 'file.tsx': null, 'piece.json': `${JSON.stringify(themesCode4, null, 2)}\n` } },
  { ...coloursLesson, sources: { 'example.tsx': null } },
  { ...settingsLesson, sources: { 'example.tsx': null, 'server.ts': null, 'piece.json': `${JSON.stringify(settingsCode2, null, 2)}\n` } },
  { ...signInLesson, sources: { 'server.ts': null, 'example.tsx': null, 'piece.json': `${JSON.stringify(signInCode2, null, 2)}\n` } },
  { ...secretsLesson, sources: { 'server.ts': null, 'example.tsx': null, 'piece.json': `${JSON.stringify(secretsCode2, null, 2)}\n` } },
  { ...mockHostLesson, sources: { 'greet.test.ts': null, 'server.ts': null, 'example.tsx': null } },
  { ...mountLesson, sources: { 'counter.test.tsx': null, 'counter.tsx': null } },
  { ...testServerLesson, sources: { 'server.test.ts': null } },
  { ...checkLesson, sources: { 'example.tsx': null } },
  { ...versionsLesson, sources: { 'example.tsx': null } },
  { ...devPackLesson, sources: { 'example.tsx': null } },
  { ...publishLesson, sources: { 'example.tsx': null } },
  { ...agentsLesson, sources: { 'example.tsx': null } },
]
